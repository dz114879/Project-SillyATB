import type { StatusEffect } from '../../../domain/battle/types'
import type {
  ExecutePeriodicStatusEffectsContext,
  StatusPeriodicExecutionEntry,
} from './statusTypes'
import {
  cloneStatusEffect,
  getStatusEffectStackCount,
  isFiniteNumber,
  toPositiveInteger,
} from './statusShared'

export function computeStatusPeriodicCurveMultiplier(statusEffect: StatusEffect): number {
  const curve = statusEffect.periodic?.curve

  if (!curve) {
    return 1
  }

  const totalDuration = Math.max(1, Math.floor(statusEffect.initialDuration ?? statusEffect.duration))
  const remainingDuration = Math.max(0, Math.floor(statusEffect.duration))
  const elapsedDuration = Math.max(0, totalDuration - remainingDuration)
  const progress = Math.max(0, Math.min(1, elapsedDuration / totalDuration))

  if (curve.type === 'linear') {
    return curve.from + ((curve.to - curve.from) * progress)
  }

  const exponent = isFiniteNumber(curve.exponent) ? Math.max(0.0001, curve.exponent) : 2
  const easedProgress = Math.pow(progress, exponent)

  return curve.from + ((curve.to - curve.from) * easedProgress)
}

export function executePeriodicStatusEffects(
  context: ExecutePeriodicStatusEffectsContext,
): StatusPeriodicExecutionEntry[] {
  const entries: StatusPeriodicExecutionEntry[] = []

  for (const participant of context.participants) {
    if (participant.isDefeated) {
      continue
    }

    for (const statusEffect of participant.statusEffects) {
      if (!statusEffect.periodic) {
        continue
      }

      const stackCount = getStatusEffectStackCount(statusEffect)

      if (stackCount <= 0) {
        continue
      }

      const intervalTick = toPositiveInteger(statusEffect.periodic.intervalTick, 1)
      const currentCounter = Math.max(0, Math.floor(statusEffect.periodicTickCounter ?? 0)) + 1
      statusEffect.periodicTickCounter = currentCounter

      if (currentCounter < intervalTick) {
        continue
      }

      statusEffect.periodicTickCounter = 0

      const baseValue = Math.max(0, statusEffect.periodic.baseValue)

      if (baseValue <= 0) {
        continue
      }

      const multiplier = computeStatusPeriodicCurveMultiplier(statusEffect)
      const value = Math.max(1, Math.round(baseValue * multiplier * stackCount))
      const previousHP = participant.HP

      if (statusEffect.periodic.effect === 'damage') {
        participant.HP = Math.max(0, participant.HP - value)
      } else {
        participant.HP = Math.min(participant.computedStats.maxHP, participant.HP + value)
      }

      if (participant.HP === previousHP) {
        continue
      }

      entries.push({
        participant,
        statusEffect: cloneStatusEffect(statusEffect),
        effect: statusEffect.periodic.effect,
        value,
        previousHP,
        currentHP: participant.HP,
      })
    }
  }

  return entries
}
