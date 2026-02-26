import { TARGET_RANGE_MAX, TARGET_RANGE_MIN } from '../../domain/battle/constants'
import type {
  Character,
  EnemyTargetDistanceMode,
  SkillId,
} from '../../domain/battle/types'
import type { ComplexPrioritySnapshot } from './complexPriorityEngine'
import {
  convertEffectiveDistanceToRawTargetRange,
  resolveSkillRepresentativeEffectiveDistance,
} from './distanceMetric'

export interface PlanComplexDistanceOptions {
  caster: Character
  mode: EnemyTargetDistanceMode
  prioritySnapshot: ComplexPrioritySnapshot
}

export interface ComplexDistancePlanResult {
  rawTargetRange: number | null
  consideredSkillIds: SkillId[]
}

function resolveSkillDistanceProfile(mode: EnemyTargetDistanceMode): 'balanced' | 'cautious' {
  return mode === 'cautious' ? 'cautious' : 'balanced'
}

export function planComplexDistance(options: PlanComplexDistanceOptions): ComplexDistancePlanResult {
  if (options.mode === 'aggressive') {
    return {
      rawTargetRange: TARGET_RANGE_MIN,
      consideredSkillIds: [],
    }
  }

  if (options.mode === 'escape') {
    return {
      rawTargetRange: TARGET_RANGE_MAX,
      consideredSkillIds: [],
    }
  }

  const profile = resolveSkillDistanceProfile(options.mode)
  const skillMap = new Map(options.caster.skillList.map((skill) => [skill.id, skill]))

  let weightedEffectiveDistance = 0
  let totalWeight = 0
  const consideredSkillIds: SkillId[] = []

  for (const weightedEntry of options.prioritySnapshot.weightedSkills) {
    if (!Number.isFinite(weightedEntry.weight) || weightedEntry.weight <= 0) {
      continue
    }

    const skill = skillMap.get(weightedEntry.skillId)

    if (!skill) {
      continue
    }

    const effectiveDistance = resolveSkillRepresentativeEffectiveDistance(options.caster, skill, profile)

    if (effectiveDistance === null) {
      continue
    }

    weightedEffectiveDistance += effectiveDistance * weightedEntry.weight
    totalWeight += weightedEntry.weight
    consideredSkillIds.push(skill.id)
  }

  if (totalWeight <= 0) {
    return {
      rawTargetRange: null,
      consideredSkillIds,
    }
  }

  const expectedEffectiveDistance = weightedEffectiveDistance / totalWeight

  return {
    rawTargetRange: convertEffectiveDistanceToRawTargetRange(options.caster, expectedEffectiveDistance),
    consideredSkillIds,
  }
}
