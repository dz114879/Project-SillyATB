import { matchTagsByRule } from '../../../domain/battle/tagMatch'
import type { Character, FieldState, Skill, StatusEffect } from '../../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import type { StatusControlFailure } from './statusTypes'
import { collectEffectSourcesForParticipantWithField } from '../effects/effectSources'

export interface FailNextMoveControl {
  sourceType: 'status' | 'field'
  sourceId: string
  sourceName: string
  sourceStatusEffect?: StatusEffect
  consumeStack: boolean
}

export function findFailNextMoveControl(
  participant: Character,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): FailNextMoveControl | null {
  const sources = collectEffectSourcesForParticipantWithField({
    participant,
    fieldState,
    getSettingValue,
  })

  for (const source of sources) {
    if (source.stackCount <= 0) {
      continue
    }

    if (!source.control?.failNextMove) {
      continue
    }

    return {
      sourceType: source.type,
      sourceId: source.sourceId,
      sourceName: source.sourceName,
      sourceStatusEffect: source.originStatusEffect,
      consumeStack: source.type === 'status',
    }
  }

  return null
}

export function resolveStatusControlFailure(
  caster: Character,
  skill: Skill,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): StatusControlFailure | null {
  const sources = collectEffectSourcesForParticipantWithField({
    participant: caster,
    fieldState,
    getSettingValue,
  })

  for (const source of sources) {
    if (source.stackCount <= 0) {
      continue
    }

    if (source.control?.forbidAllSkillCast) {
      return {
        code: 'status_forbid_all_skill_cast',
        reason: `${caster.name} 受 ${source.sourceName} 影响，当前无法施放技能。`,
      }
    }

    if (matchTagsByRule(skill.tags, source.control?.forbidSkillTags)) {
      return {
        code: 'status_forbid_skill_tags',
        reason: `${caster.name} 受 ${source.sourceName} 影响，无法施放标签为 [${skill.tags.join(', ')}] 的技能。`,
      }
    }
  }

  return null
}
