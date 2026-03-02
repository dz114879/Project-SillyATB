import type {
  EnemySimpleCastAiConfig,
  EnemySimpleCycleStep,
} from '../../../domain/battle/types'

import {
  cloneValue,
  isRecord,
  normalizeMatchMode,
  normalizeStringArray,
} from './shared'

export function normalizeSimpleCycleStep(step: unknown): EnemySimpleCycleStep | null {
  if (!isRecord(step) || typeof step.type !== 'string') {
    return null
  }

  if (step.type === 'fixedSkill') {
    if (typeof step.skillId !== 'string' || !step.skillId.trim()) {
      return null
    }

    return {
      type: 'fixedSkill',
      skillId: step.skillId.trim(),
    }
  }

  if (step.type === 'skillIdPool') {
    const skillIds = normalizeStringArray(step.skillIds)

    if (skillIds.length === 0) {
      return null
    }

    return {
      type: 'skillIdPool',
      skillIds,
    }
  }

  if (step.type === 'tagPool') {
    const tags = normalizeStringArray(step.tags)

    if (tags.length === 0) {
      return null
    }

    return {
      type: 'tagPool',
      tags,
      matchMode: normalizeMatchMode(step.matchMode),
    }
  }

  return null
}

export function normalizeSimpleConfig(base: EnemySimpleCastAiConfig, override: unknown): EnemySimpleCastAiConfig {
  if (!isRecord(override)) {
    return cloneValue(base)
  }

  const basicSkillTags = normalizeStringArray(override.basicSkillTags)
  const normalizedCycle = Array.isArray(override.cycle)
    ? override.cycle
      .map((step) => normalizeSimpleCycleStep(step))
      .filter((step): step is EnemySimpleCycleStep => step !== null)
    : []

  return {
    basicSkillTags: basicSkillTags.length > 0 ? basicSkillTags : cloneValue(base.basicSkillTags),
    cycle: normalizedCycle.length > 0 ? normalizedCycle : cloneValue(base.cycle),
  }
}
