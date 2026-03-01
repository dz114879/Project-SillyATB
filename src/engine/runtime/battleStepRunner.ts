import { GAUGE_MAX } from '../../domain/battle/constants'
import type {
  BattleEvent,
  BattleLogMeta,
  BattleState,
  Character,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EventQueue } from '../eventQueue'
import { createHiddenStatusLogMeta } from '../logMeta'
import { enqueueAutoEnemyCommands } from '../ai/enemyAutoCommand'
import { getFieldEffectById } from '@/data/registry'
import {
  flushPendingCommandsToEventQueue,
  hasPendingCommandForCaster,
  upsertPendingCommand,
} from '../systems/commandBuffer'
import { updateCooldowns } from '../systems/cooldownSystem'
import { updateGauges } from '../systems/gaugeSystem'
import { syncAnimState, updateMovement } from '../systems/movementSystem'
import { tickFieldState } from '../systems/fieldSystem'
import {
  emitDistanceChangedIfNeeded,
  enqueueEscapeCastInterruptsByDistance,
} from '../systems/escape/escapeDistanceGuard'
import {
  recomputeParticipantsComputedStats,
  executePeriodicStatusEffects,
  tickStatusEffects,
} from '../systems/statusSystem'
import type {
  StatusDecayEntry,
  StatusPeriodicExecutionEntry,
} from '../systems/statusSystem'
import type { BattleHookName } from '../hooks/hookBus'
import type { EnemyAiRuntime } from './enemyAiRuntime'
import type {
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from '../systems/commandSystem'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

interface EnqueueCastCompletionEventsOptions {
  state: BattleState
  eventQueue: EventQueue
  createEvent: CreateEvent
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  syncEventQueueSnapshot: () => void
}

export interface RunBattleStepOptions {
  state: BattleState
  eventQueue: EventQueue
  createEvent: CreateEvent
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  syncEventQueueSnapshot: () => void
  hasQueuedSkillCastStartForCaster: (casterId: number) => boolean
  processEventQueue: () => void
  runModTickSystems: () => void
  validateCommand: (context: ValidateCommandContext, options?: ValidateCommandOptions) => CommandValidationResult
  handleExpiredStatuses: (expiredEntries: StatusDecayEntry[], reasonText: string) => void
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  random: () => number
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  enemyAiRuntime: EnemyAiRuntime
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
}

function snapshotParticipantPositions(participants: Character[]): Map<number, number> {
  const snapshot = new Map<number, number>()

  for (const participant of participants) {
    snapshot.set(participant.id, participant.position)
  }

  return snapshot
}

function findMovementOpponent(participants: Character[], self: Character): Character | null {
  return participants.find((participant) => participant.id !== self.id && !participant.isDefeated) ?? null
}

function emitDistanceChangesAfterMovement(
  options: RunBattleStepOptions,
  previousPositions: Map<number, number>,
): void {
  let interruptEnqueued = 0

  for (const participant of options.state.participants) {
    const previousPosition = previousPositions.get(participant.id)

    if (previousPosition === undefined || previousPosition === participant.position) {
      continue
    }

    const opponent = findMovementOpponent(options.state.participants, participant)

    if (!opponent) {
      continue
    }

    const previousOpponentPosition = previousPositions.get(opponent.id) ?? opponent.position
    const beforeDistance = Math.abs(previousPosition - previousOpponentPosition)
    const afterDistance = Math.abs(participant.position - opponent.position)

    if (beforeDistance === afterDistance) {
      continue
    }

    const sourceEvent = options.createEvent('MoveStep', participant.id, [opponent.id])
    const hookEvent = emitDistanceChangedIfNeeded({
      currentTick: options.state.currentTick,
      source: 'movement',
      left: participant,
      right: opponent,
      beforeDistance,
      afterDistance,
      createEvent: options.createEvent,
      emitHook: options.emitHook,
      enqueueEvent: (event) => options.eventQueue.enqueue(event),
      sourceEvent,
    })

    if (!hookEvent) {
      continue
    }

    interruptEnqueued += enqueueEscapeCastInterruptsByDistance({
      currentTick: options.state.currentTick,
      source: 'movement',
      left: participant,
      right: opponent,
      beforeDistance,
      afterDistance,
      createEvent: options.createEvent,
      emitHook: options.emitHook,
      enqueueEvent: (event) => options.eventQueue.enqueue(event),
      sourceEvent: hookEvent,
    })
  }

  if (interruptEnqueued > 0) {
    options.syncEventQueueSnapshot()
  }
}

function handlePeriodicStatusEntries(options: RunBattleStepOptions, periodicEntries: StatusPeriodicExecutionEntry[]): void {
  if (periodicEntries.length === 0) {
    return
  }

  let queuedDefeat = false

  for (const entry of periodicEntries) {
    const changeText = entry.effect === 'damage' ? '受到' : '回复'
    const source = entry.source
    const sourceLabel = source.type === 'status' ? '状态' : '场地效果'
    const logMeta = source.type === 'status'
      ? createHiddenStatusLogMeta(source.originStatusEffect)
      : { topic: 'field.state' }
    options.appendSystemLog(
      `${entry.participant.name} 因${sourceLabel} ${source.sourceName} ${changeText} ${entry.value} 点生命（${entry.currentHP}/${entry.participant.computedStats.maxHP}）。`,
      logMeta,
    )

    if (entry.effect !== 'damage') {
      continue
    }

    if (entry.currentHP > 0 || entry.participant.isDefeated || options.hasQueuedDefeatForTarget(entry.participant.id)) {
      continue
    }

    const defeatActorId = Number.isFinite(source.sourceCharacterId)
      ? source.sourceCharacterId
      : entry.participant.id

    const defeatPayload = source.type === 'status'
      ? {
          trigger: 'status_periodic',
          statusEffectId: source.sourceId,
        }
      : {
          trigger: 'field_periodic',
          fieldEffectId: source.sourceId,
        }

    options.eventQueue.enqueue(
      options.createEvent('Defeat', defeatActorId, [entry.participant.id], undefined, defeatPayload),
    )
    queuedDefeat = true
  }

  if (queuedDefeat) {
    options.syncEventQueueSnapshot()
  }
}

function hasQueuedSkillEffectApplyForCaster(eventQueue: EventQueue, casterId: number): boolean {
  return eventQueue.snapshot().some((event) => event.type === 'SkillEffectApply' && event.actorId === casterId)
}

function enqueueCastCompletionEvents(options: EnqueueCastCompletionEventsOptions): void {
  for (const participant of options.state.participants) {
    if (participant.isDefeated) {
      continue
    }

    if (participant.chargeState !== 'casting') {
      continue
    }

    if (participant.castGauge < GAUGE_MAX) {
      continue
    }

    if (participant.isMoving) {
      continue
    }

    const command = participant.currentCommand

    if (!command) {
      continue
    }

    if (hasQueuedSkillEffectApplyForCaster(options.eventQueue, participant.id)) {
      continue
    }

    if (participant.castSessionId) {
      continue
    }

    options.eventQueue.enqueue(
      options.createEvent('SkillEffectApply', participant.id, command.targetIds, command.skillId, {
        trigger: 'cast_complete',
      }),
    )
    options.appendSystemLog(`${participant.name} 吟唱完成，准备释放 ${command.skillId}。`)
  }

  options.syncEventQueueSnapshot()
}

export function runBattleStep(options: RunBattleStepOptions): void {
  options.state.currentTick += 1

  for (const participant of options.state.participants) {
    if (!participant.isInterrupted) {
      continue
    }

    participant.isInterrupted = false
  }

  const fieldTickResult = tickFieldState(options.state)

  if (fieldTickResult.expired && fieldTickResult.previous) {
    const fieldEffectId = fieldTickResult.previous.effectId ?? fieldTickResult.previous.id
    const fieldDefinition = fieldEffectId ? getFieldEffectById(fieldEffectId) : null
    const fieldName = fieldDefinition?.name ?? fieldTickResult.previous.name
    options.appendSystemLog(
      `场地效果 ${fieldName} 已结束（tick 衰减）。`,
      { topic: 'field.state' },
    )
  }

  const periodicEntries = executePeriodicStatusEffects({
    participants: options.state.participants,
    fieldState: options.state.fieldState,
    getSettingValue: options.getSettingValue,
  })
  handlePeriodicStatusEntries(options, periodicEntries)

  const expiredTickStatuses = tickStatusEffects({
    participants: options.state.participants,
  })

  options.handleExpiredStatuses(expiredTickStatuses, 'tick 衰减')
  recomputeParticipantsComputedStats(
    options.state.participants,
    options.state.fieldState,
    options.getSettingValue,
  )

  updateCooldowns({ participants: options.state.participants, appendLog: options.appendSystemLog })
  updateGauges({
    participants: options.state.participants,
    currentTick: options.state.currentTick,
    appendLog: options.appendSystemLog,
    onActionGaugeFull: (participant, gaugeSnapshot) => {
      const hookEvent = options.createEvent(
        'ActionGaugeFull',
        participant.id,
        [participant.id],
      )

      const hookName: BattleHookName = participant.role === 'ally' ? 'onAllyActionGaugeFull' : 'onEnemyActionGaugeFull'

      options.emitHook(hookName, hookEvent, {
        source: 'gauge_tick',
        ...gaugeSnapshot,
      })
    },
  })
  enqueueAutoEnemyCommands({
    participants: options.state.participants,
    currentTick: options.state.currentTick,
    fieldState: options.state.fieldState,
    random: options.random,
    getSettingValue: options.getSettingValue,
    enemyAiRuntime: options.enemyAiRuntime,
    hasPendingCommandForCaster: (casterId) => hasPendingCommandForCaster(options.state.pendingCommands, casterId),
    hasQueuedSkillCastStartForCaster: options.hasQueuedSkillCastStartForCaster,
    upsertPendingCommand: (command) => {
      upsertPendingCommand(options.state.pendingCommands, command)
    },
    appendLog: options.appendSystemLog,
    validateCommand: options.validateCommand,
  })
  flushPendingCommandsToEventQueue({
    pendingCommands: options.state.pendingCommands,
    createEvent: options.createEvent,
    enqueueBatch: (events) => {
      options.eventQueue.enqueueBatch(events)
      options.syncEventQueueSnapshot()
    },
  })
  const previousPositions = snapshotParticipantPositions(options.state.participants)
  updateMovement({
    participants: options.state.participants,
    currentTick: options.state.currentTick,
    fieldState: options.state.fieldState,
    getSettingValue: options.getSettingValue,
    appendLog: options.appendSystemLog,
  })
  emitDistanceChangesAfterMovement(options, previousPositions)
  enqueueCastCompletionEvents({
    state: options.state,
    eventQueue: options.eventQueue,
    createEvent: options.createEvent,
    appendSystemLog: options.appendSystemLog,
    syncEventQueueSnapshot: options.syncEventQueueSnapshot,
  })
  options.runModTickSystems()
  options.processEventQueue()
  recomputeParticipantsComputedStats(
    options.state.participants,
    options.state.fieldState,
    options.getSettingValue,
  )
  syncAnimState(options.state.participants)
}
