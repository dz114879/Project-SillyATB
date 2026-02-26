import type {
  Character,
  Skill,
} from '@/domain/battle/types'

import {
  requiresManualSkillTarget,
  resolveSkillTargetsByType,
} from '../skillAvailability'

export interface SkillTargetResolution {
  targetIds: number[] | null
  fallbackMessage: string | null
}

export interface ResolveSkillTargetIdsOptions {
  participants: Character[]
  t: (key: string, params?: Record<string, string | number>) => string
}

export function resolveSkillTargetIds(
  skill: Skill,
  player: Character,
  options: ResolveSkillTargetIdsOptions,
): SkillTargetResolution {
  if (skill.targetType === 'none') {
    return {
      targetIds: [],
      fallbackMessage: null,
    }
  }

  if (skill.targetType === 'self') {
    return {
      targetIds: [player.id],
      fallbackMessage: null,
    }
  }

  const candidates = resolveSkillTargetsByType(skill, player, options.participants)

  if (!requiresManualSkillTarget(skill.targetType)) {
    return {
      targetIds: candidates.map((target) => target.id),
      fallbackMessage: null,
    }
  }

  if (candidates.length === 0) {
    return {
      targetIds: null,
      fallbackMessage: null,
    }
  }

  if (candidates.length === 1) {
    return {
      targetIds: [candidates[0].id],
      fallbackMessage: null,
    }
  }

  const fallbackTarget = [...candidates].sort((left, right) => left.id - right.id)[0]

  return {
    targetIds: [fallbackTarget.id],
    fallbackMessage: options.t('command.autoTargetFallback'),
  }
}
