import { TARGET_RANGE_MAX, TARGET_RANGE_MIN } from '../../domain/battle/constants'
import type {
  Character,
  EnemyTargetDistanceMode,
  Skill,
  SkillId,
} from '../../domain/battle/types'
import { resolveRawTargetRangeBySkill } from './distanceMetric'

export interface PlanSimpleDistanceOptions {
  caster: Character
  mode: EnemyTargetDistanceMode
  nextPreselectedSkillId: SkillId | null
  fallbackSkill: Skill | null
}

export interface SimpleDistancePlanResult {
  rawTargetRange: number | null
  source: 'constant' | 'next_preselected' | 'fallback_skill' | 'none'
  skillId: SkillId | null
}

function resolveSkillDistanceProfile(mode: EnemyTargetDistanceMode): 'balanced' | 'cautious' {
  return mode === 'cautious' ? 'cautious' : 'balanced'
}

export function planSimpleDistance(options: PlanSimpleDistanceOptions): SimpleDistancePlanResult {
  if (options.mode === 'aggressive') {
    return {
      rawTargetRange: TARGET_RANGE_MIN,
      source: 'constant',
      skillId: null,
    }
  }

  if (options.mode === 'escape') {
    return {
      rawTargetRange: TARGET_RANGE_MAX,
      source: 'constant',
      skillId: null,
    }
  }

  const profile = resolveSkillDistanceProfile(options.mode)

  if (options.nextPreselectedSkillId) {
    const nextSkill = options.caster.skillList.find((skill) => skill.id === options.nextPreselectedSkillId)

    if (nextSkill) {
      return {
        rawTargetRange: resolveRawTargetRangeBySkill(options.caster, nextSkill, profile),
        source: 'next_preselected',
        skillId: nextSkill.id,
      }
    }
  }

  if (options.fallbackSkill) {
    return {
      rawTargetRange: resolveRawTargetRangeBySkill(options.caster, options.fallbackSkill, profile),
      source: 'fallback_skill',
      skillId: options.fallbackSkill.id,
    }
  }

  return {
    rawTargetRange: null,
    source: 'none',
    skillId: null,
  }
}
