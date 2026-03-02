import type { Character, StatusPeriodicConfig } from '../../../domain/battle/types'
import type { EffectSourceInstance } from './effectSources'
import { isFiniteNumber, toPositiveInteger } from '../status/statusShared'

export interface PeriodicEffectExecutionEntry {
  participant: Character
  source: EffectSourceInstance
  effect: 'damage' | 'heal'
  value: number
  previousHP: number
  currentHP: number
}

export interface ExecutePeriodicEffectSourcesContext {
  sources: EffectSourceInstance[]
}

function normalizeDurationValue(value: unknown, fallback: number): number {
  if (!isFiniteNumber(value)) {
    return fallback
  }

  return Math.floor(value)
}

export function computePeriodicCurveMultiplier(
  periodic: StatusPeriodicConfig,
  runtime: {
    initialDuration?: number
    remainingDuration?: number
  } = {},
): number {
  const curve = periodic.curve

  if (!curve) {
    return 1
  }

  const totalDuration = Math.max(1, normalizeDurationValue(runtime.initialDuration ?? runtime.remainingDuration, 1))
  const remainingDuration = Math.max(0, normalizeDurationValue(runtime.remainingDuration ?? totalDuration, totalDuration))
  const elapsedDuration = Math.max(0, totalDuration - remainingDuration)
  const progress = Math.max(0, Math.min(1, elapsedDuration / totalDuration))

  if (curve.type === 'linear') {
    return curve.from + ((curve.to - curve.from) * progress)
  }

  const exponent = isFiniteNumber(curve.exponent) ? Math.max(0.0001, curve.exponent) : 2
  const easedProgress = Math.pow(progress, exponent)

  return curve.from + ((curve.to - curve.from) * easedProgress)
}

export function executePeriodicEffectSources(
  context: ExecutePeriodicEffectSourcesContext,
): PeriodicEffectExecutionEntry[] {
  const entries: PeriodicEffectExecutionEntry[] = []

  for (const source of context.sources) {
    const participant = source.owner

    if (participant.isDefeated) {
      continue
    }

    if (!source.periodic) {
      continue
    }

    if (source.stackCount <= 0) {
      continue
    }

    const intervalTick = toPositiveInteger(source.periodic.intervalTick, 1)
    const counter = source.periodicCounter
    const currentCounter = (counter?.get() ?? 0) + 1

    if (counter) {
      counter.set(currentCounter)
    }

    if (currentCounter < intervalTick) {
      continue
    }

    if (counter) {
      counter.set(0)
    }

    const baseValue = Math.max(0, source.periodic.baseValue)

    if (baseValue <= 0) {
      continue
    }

    const multiplier = computePeriodicCurveMultiplier(source.periodic, {
      initialDuration: source.initialDuration,
      remainingDuration: source.remainingDuration,
    })
    const value = Math.max(1, Math.round(baseValue * multiplier * source.stackCount))
    const previousHP = participant.HP

    if (source.periodic.effect === 'damage') {
      participant.HP = Math.max(0, participant.HP - value)
    } else {
      participant.HP = Math.min(participant.computedStats.maxHP, participant.HP + value)
    }

    if (participant.HP === previousHP) {
      continue
    }

    entries.push({
      participant,
      source,
      effect: source.periodic.effect,
      value,
      previousHP,
      currentHP: participant.HP,
    })
  }

  return entries
}
