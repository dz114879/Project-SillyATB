import type { StatusEffect } from '../../../domain/battle/types'
import type {
  ExecutePeriodicStatusEffectsContext,
  StatusPeriodicExecutionEntry,
} from './statusTypes'
import { collectEffectSourcesForParticipantsWithField } from '../effects/effectSources'
import {
  computePeriodicCurveMultiplier,
  executePeriodicEffectSources,
} from '../effects/effectPeriodic'

export function computeStatusPeriodicCurveMultiplier(statusEffect: StatusEffect): number {
  if (!statusEffect.periodic) {
    return 1
  }

  return computePeriodicCurveMultiplier(statusEffect.periodic, {
    initialDuration: statusEffect.initialDuration ?? statusEffect.duration,
    remainingDuration: statusEffect.duration,
  })
}

export function executePeriodicStatusEffects(
  context: ExecutePeriodicStatusEffectsContext,
): StatusPeriodicExecutionEntry[] {
  const sources = collectEffectSourcesForParticipantsWithField({
    participants: context.participants,
    fieldState: context.fieldState,
    getSettingValue: context.getSettingValue,
  })
  const entries = executePeriodicEffectSources({
    sources,
  })

  return entries.map((entry) => ({
    participant: entry.participant,
    source: entry.source,
    effect: entry.effect,
    value: entry.value,
    previousHP: entry.previousHP,
    currentHP: entry.currentHP,
  }))
}
