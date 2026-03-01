import type {
  BattleEvent,
  BattleConclusion,
  BattleLogMeta,
  CastSessionRuntimeRecord,
  Character,
  SkillEffectResult,
  FieldState,
  SetFieldStateResult,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EventQueue } from '../eventQueue'
import type { BattleHookName } from '../hooks/hookBus'
import type { ModifierPipeline } from '../hooks/pipeline'
import { dispatchBattleEvent } from './eventDispatcher'
import type { CreateCastSessionPayload } from './types'
import type { CustomEffectExecutorRegistry } from '@/mods/runtime/registry/customEffectExecutorRegistry'
import type { AttackOutcomeEvaluator } from '@/mods/runtime/registry/attackOutcomeRuleRegistry'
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

interface ProcessEventQueueOptions {
  participants: Character[]
  currentTick: number
  eventQueue: EventQueue
  modifierPipeline: ModifierPipeline
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
  createEvent: CreateEvent
  getParticipantById: (participantId: number) => Character | null
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  syncEventQueueSnapshot: () => void
  createCastSession: (payload: CreateCastSessionPayload) => CastSessionRuntimeRecord
  getCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  setBattleConclusion: (conclusion: BattleConclusion, actorId?: number | null) => void
  getBattleConclusion: () => BattleConclusion
  getBattleConclusionActorId: () => number | null
  getFieldState: () => FieldState | null
  setFieldState: (nextFieldState: FieldState) => SetFieldStateResult
  clearFieldState: (reason?: string) => FieldState | null
  getCastSessionByCaster: (casterId: number) => CastSessionRuntimeRecord | null
  appendCastSessionEffectResult: (castSessionId: string, result: SkillEffectResult) => CastSessionRuntimeRecord | null
  advanceCastSessionStep: (castSessionId: string) => CastSessionRuntimeRecord | null
  markCastSessionWaiting: (
    castSessionId: string,
    waitingEffectId: string,
    waitingTargetIds: number[],
  ) => CastSessionRuntimeRecord | null
  markCastSessionTargetResolved: (
    castSessionId: string,
    waitingEffectId: string,
    targetId: number,
  ) => CastSessionRuntimeRecord | null
  completeCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  cancelCastSession: (castSessionId: string, reason: string) => CastSessionRuntimeRecord | null
  cancelCastSessionsByCaster: (casterId: number, reason: string) => string[]
  validateCommand: (
    context: ValidateCommandContext,
    options?: ValidateCommandOptions,
  ) => CommandValidationResult
  customEffectExecutorRegistry: CustomEffectExecutorRegistry
  evaluateAttackOutcome: AttackOutcomeEvaluator
}

export function processBattleEventQueue(options: ProcessEventQueueOptions): void {
  const deferredEvents: BattleEvent[] = []
  const deferSkillCastStartEvent = (
    event: BattleEvent,
    casterName: string,
    skillId: string,
    reason: string,
    deferredKey: string,
  ) => {
    const previousKey = typeof event.payload?.deferredKey === 'string' ? event.payload.deferredKey : null

    if (previousKey !== deferredKey) {
      options.appendSystemLog(`技能释放失败：${casterName} -> ${skillId}，原因：${reason}（将自动重试）。`)
    }

    deferredEvents.push({
      ...event,
      payload: {
        ...(event.payload ?? {}),
        deferredKey,
        deferredReason: reason,
      },
    })
  }

  while (true) {
    const dequeuedEvent = options.eventQueue.dequeue()

    if (!dequeuedEvent) {
      break
    }

    const beforePipelineResult = options.modifierPipeline.run({
      timing: 'before',
      event: dequeuedEvent,
      participants: options.participants,
      fieldState: options.getFieldState(),
      getSettingValue: options.getSettingValue,
    })

    if (beforePipelineResult.cancelled) {
      options.appendSystemLog(
        `事件 ${dequeuedEvent.type} 被 before modifier 取消：${beforePipelineResult.reason ?? '未提供原因'}。`,
      )
      continue
    }

    const currentEvent = beforePipelineResult.event
    let eventMetadata: Record<string, unknown> = {
      modifiedByBeforePipeline: beforePipelineResult.modified,
    }

    options.emitHook('beforeEvent', currentEvent, eventMetadata)
    const dispatchResult = dispatchBattleEvent(currentEvent, {
      participants: options.participants,
      currentTick: options.currentTick,
      getParticipantById: options.getParticipantById,
      appendSystemLog: options.appendSystemLog,
      emitHook: options.emitHook,
      createEvent: options.createEvent,
      enqueueEvent: (event) => {
        options.eventQueue.enqueue(event)
      },
      hasQueuedDefeatForTarget: options.hasQueuedDefeatForTarget,
      getSettingValue: options.getSettingValue,
      deferSkillCastStartEvent,
      createCastSession: options.createCastSession,
      getCastSession: options.getCastSession,
      setBattleConclusion: options.setBattleConclusion,
      getBattleConclusion: options.getBattleConclusion,
      getBattleConclusionActorId: options.getBattleConclusionActorId,
      getFieldState: options.getFieldState,
      setFieldState: options.setFieldState,
      clearFieldState: options.clearFieldState,
      getCastSessionByCaster: options.getCastSessionByCaster,
      appendCastSessionEffectResult: options.appendCastSessionEffectResult,
      advanceCastSessionStep: options.advanceCastSessionStep,
      markCastSessionWaiting: options.markCastSessionWaiting,
      markCastSessionTargetResolved: options.markCastSessionTargetResolved,
      completeCastSession: options.completeCastSession,
      cancelCastSession: options.cancelCastSession,
      cancelCastSessionsByCaster: options.cancelCastSessionsByCaster,
      validateCommand: options.validateCommand,
      customEffectExecutorRegistry: options.customEffectExecutorRegistry,
      evaluateAttackOutcome: options.evaluateAttackOutcome,
    })

    if (dispatchResult.handled) {
      eventMetadata = {
        ...eventMetadata,
        ...dispatchResult.metadata,
      }
    } else {
      options.appendSystemLog(`处理事件 ${currentEvent.type}`)
    }

    const afterPipelineResult = options.modifierPipeline.run({
      timing: 'after',
      event: currentEvent,
      participants: options.participants,
      fieldState: options.getFieldState(),
      getSettingValue: options.getSettingValue,
    })

    if (!afterPipelineResult.cancelled) {
      options.emitHook('afterEvent', afterPipelineResult.event, {
        ...eventMetadata,
        modifiedByAfterPipeline: afterPipelineResult.modified,
      })
    }
  }

  if (deferredEvents.length > 0) {
    options.eventQueue.enqueueBatch(deferredEvents)
  }

  options.syncEventQueueSnapshot()
}
