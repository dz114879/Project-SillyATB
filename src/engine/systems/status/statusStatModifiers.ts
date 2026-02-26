import type { ModifierOperation } from '../../../domain/battle/enums'
import type { Character, CharacterBaseStats } from '../../../domain/battle/types'
import {
  BASE_STAT_KEYS,
  getStatusEffectStackCount,
  isFiniteNumber,
  sanitizeComputedStats,
} from './statusShared'

function isBaseStatKey(stat: string): stat is keyof CharacterBaseStats {
  return BASE_STAT_KEYS.includes(stat as keyof CharacterBaseStats)
}

export function applyModifierOperation(baseValue: number, op: ModifierOperation, value: number): number {
  if (!isFiniteNumber(baseValue)) {
    return baseValue
  }

  if (!isFiniteNumber(value)) {
    return baseValue
  }

  if (op === 'add') {
    return baseValue + value
  }

  if (op === 'mul') {
    return baseValue * value
  }

  return value
}

export function recomputeParticipantComputedStats(participant: Character): void {
  const nextStats: CharacterBaseStats = {
    ...participant.baseStats,
  }

  for (const statusEffect of participant.statusEffects) {
    const stackCount = getStatusEffectStackCount(statusEffect)

    if (stackCount <= 0) {
      continue
    }

    for (const statModifier of statusEffect.statModifiers) {
      if (!isBaseStatKey(statModifier.stat)) {
        continue
      }

      for (let stackIndex = 0; stackIndex < stackCount; stackIndex += 1) {
        nextStats[statModifier.stat] = applyModifierOperation(
          nextStats[statModifier.stat],
          statModifier.op,
          statModifier.value,
        )
      }
    }
  }

  const sanitized = sanitizeComputedStats(nextStats)

  participant.computedStats = sanitized
  participant.HP = Math.max(0, Math.min(participant.HP, sanitized.maxHP))
  participant.MP = Math.max(0, Math.min(participant.MP, sanitized.maxMP))
}

export function recomputeParticipantsComputedStats(participants: Character[]): void {
  for (const participant of participants) {
    recomputeParticipantComputedStats(participant)
  }
}
