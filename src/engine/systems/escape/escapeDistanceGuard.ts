import type {
  BattleEvent,
  Character,
} from '../../../domain/battle/types'
import type { BattleHookName } from '../../hooks/hookBus'

const ESCAPE_INTERRUPT_DISTANCE = 600

let lastInterruptTick = -1
const interruptDedup = new Set<string>()

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

type EmitHook = (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void

type EnqueueEvent = (event: BattleEvent) => void

export interface DistanceChangePayload {
  currentTick: number
  source: string
  left: Character
  right: Character
  beforeDistance: number
  afterDistance: number
  createEvent: CreateEvent
  emitHook: EmitHook
  enqueueEvent: EnqueueEvent
  sourceEvent?: BattleEvent
}

function resetDedupIfNeeded(currentTick: number): void {
  if (currentTick === lastInterruptTick) {
    return
  }

  lastInterruptTick = currentTick
  interruptDedup.clear()
}

function resolveHookEvent(options: DistanceChangePayload): BattleEvent {
  if (options.sourceEvent) {
    return options.sourceEvent
  }

  return options.createEvent('MoveStep', options.left.id, [options.right.id])
}

function isEscapeCastOnTarget(caster: Character, targetId: number): boolean {
  if (caster.isDefeated || caster.chargeState !== 'casting') {
    return false
  }

  const command = caster.currentCommand

  if (!command || !command.targetIds.includes(targetId)) {
    return false
  }

  const skill = caster.skillList.find((entry) => entry.id === command.skillId)

  return skill?.battleOutcomeOnCastComplete === 'escape'
}

export function emitDistanceChangedIfNeeded(options: DistanceChangePayload): BattleEvent | null {
  if (options.beforeDistance === options.afterDistance) {
    return null
  }

  const event = resolveHookEvent(options)

  options.emitHook('onDistanceChanged', event, {
    source: options.source,
    leftId: options.left.id,
    rightId: options.right.id,
    beforeDistance: options.beforeDistance,
    afterDistance: options.afterDistance,
  })

  return event
}

export function enqueueEscapeCastInterruptsByDistance(options: DistanceChangePayload): number {
  if (options.afterDistance > ESCAPE_INTERRUPT_DISTANCE) {
    return 0
  }

  const event = resolveHookEvent(options)
  resetDedupIfNeeded(options.currentTick)

  const pairs: Array<[Character, Character]> = [
    [options.left, options.right],
    [options.right, options.left],
  ]
  let enqueued = 0

  for (const [caster, target] of pairs) {
    if (!isEscapeCastOnTarget(caster, target.id)) {
      continue
    }

    const dedupeKey = `${options.currentTick}:${caster.id}:${target.id}`

    if (interruptDedup.has(dedupeKey)) {
      continue
    }

    interruptDedup.add(dedupeKey)
    options.enqueueEvent(
      options.createEvent('Interrupt', event.actorId, [caster.id], event.skillId, {
        reason: '距离过近，脱离失败',
      }),
    )
    enqueued += 1
  }

  return enqueued
}
