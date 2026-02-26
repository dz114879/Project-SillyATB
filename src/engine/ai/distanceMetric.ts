import type {
  Character,
  Skill,
} from '../../domain/battle/types'

export type SkillRangeDistanceProfile = 'balanced' | 'cautious'

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  return Math.max(0, value)
}

function resolveEffectiveRangeBounds(caster: Character, skill: Skill): { min: number; max: number } {
  const effectiveMin = sanitizeNonNegative(skill.minRange - caster.computedStats.reach)
  const effectiveMax = sanitizeNonNegative(skill.maxRange)

  return {
    min: Math.min(effectiveMin, effectiveMax),
    max: Math.max(effectiveMin, effectiveMax),
  }
}

export function resolveSkillRepresentativeEffectiveDistance(
  caster: Character,
  skill: Skill,
  profile: SkillRangeDistanceProfile,
): number | null {
  if (skill.targetType === 'self' || skill.targetType === 'none') {
    return null
  }

  const bounds = resolveEffectiveRangeBounds(caster, skill)

  if (profile === 'cautious') {
    return bounds.max
  }

  return (bounds.min + bounds.max) / 2
}

export function convertEffectiveDistanceToRawTargetRange(caster: Character, effectiveDistance: number): number | null {
  if (!Number.isFinite(effectiveDistance)) {
    return null
  }

  const safeEffectiveDistance = Math.max(0, effectiveDistance)
  const safeReach = sanitizeNonNegative(caster.computedStats.reach)

  return safeEffectiveDistance + safeReach
}

export function resolveRawTargetRangeBySkill(
  caster: Character,
  skill: Skill,
  profile: SkillRangeDistanceProfile,
): number | null {
  const effectiveDistance = resolveSkillRepresentativeEffectiveDistance(caster, skill, profile)

  if (effectiveDistance === null) {
    return null
  }

  return convertEffectiveDistanceToRawTargetRange(caster, effectiveDistance)
}
