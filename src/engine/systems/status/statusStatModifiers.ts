import type { ModifierOperation } from '../../../domain/battle/enums'
import type { Character, CharacterBaseStats, FieldState } from '../../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import {
  BASE_STAT_KEYS,
  isFiniteNumber,
  sanitizeComputedStats,
} from './statusShared'
import { collectEffectSourcesForParticipantWithField } from '../effects/effectSources'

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

export function recomputeParticipantComputedStats(
  participant: Character,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): void {
  const nextStats: CharacterBaseStats = {
    ...participant.baseStats,
  }
  const sources = collectEffectSourcesForParticipantWithField({
    participant,
    fieldState,
    getSettingValue,
  })

  for (const source of sources) {
    if (source.stackCount <= 0) {
      continue
    }

    for (const statModifier of source.statModifiers) {
      if (!isBaseStatKey(statModifier.stat)) {
        continue
      }

      for (let stackIndex = 0; stackIndex < source.stackCount; stackIndex += 1) {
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

export function recomputeParticipantsComputedStats(
  participants: Character[],
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): void {
  for (const participant of participants) {
    recomputeParticipantComputedStats(participant, fieldState, getSettingValue)
  }
}
