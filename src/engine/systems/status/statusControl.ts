import { matchTagsByRule } from '../../../domain/battle/tagMatch'
import type { Character, Skill, StatusEffect } from '../../../domain/battle/types'
import type { StatusControlFailure } from './statusTypes'
import { getStatusEffectStackCount } from './statusShared'

export function findFailNextMoveStatus(participant: Character): StatusEffect | null {
  for (const statusEffect of participant.statusEffects) {
    if (!statusEffect.control?.failNextMove) {
      continue
    }

    if (getStatusEffectStackCount(statusEffect) <= 0) {
      continue
    }

    return statusEffect
  }

  return null
}

export function resolveStatusControlFailure(caster: Character, skill: Skill): StatusControlFailure | null {
  for (const statusEffect of caster.statusEffects) {
    if (getStatusEffectStackCount(statusEffect) <= 0) {
      continue
    }

    if (statusEffect.control?.forbidAllSkillCast) {
      return {
        code: 'status_forbid_all_skill_cast',
        reason: `${caster.name} 受 ${statusEffect.name} 影响，当前无法施放技能。`,
      }
    }

    if (matchTagsByRule(skill.tags, statusEffect.control?.forbidSkillTags)) {
      return {
        code: 'status_forbid_skill_tags',
        reason: `${caster.name} 受 ${statusEffect.name} 影响，无法施放标签为 [${skill.tags.join(', ')}] 的技能。`,
      }
    }
  }

  return null
}
