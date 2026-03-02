import type {
  EnemyTargetDistanceAiConfig,
  EnemyTargetDistanceMode,
  EnemyTargetDistanceModeRule,
  EnemyTargetDistanceModeStrategy,
} from '../../../domain/battle/types'

import {
  ENEMY_TARGET_DISTANCE_MODES,
  ENEMY_TARGET_DISTANCE_MODE_STRATEGIES,
} from './constants'
import { normalizeCondition } from './normalizeCondition'
import {
  cloneValue,
  isRecord,
} from './shared'

export function normalizeDistanceModeRule(rule: unknown): EnemyTargetDistanceModeRule | null {
  if (!isRecord(rule)) {
    return null
  }

  const when = normalizeCondition(rule.when)

  if (!when) {
    return null
  }

  if (
    typeof rule.mode !== 'string'
    || !ENEMY_TARGET_DISTANCE_MODES.includes(rule.mode as EnemyTargetDistanceMode)
  ) {
    return null
  }

  return {
    when,
    mode: rule.mode as EnemyTargetDistanceMode,
  }
}

export function normalizeDistanceConfig(base: EnemyTargetDistanceAiConfig, override: unknown): EnemyTargetDistanceAiConfig {
  if (!isRecord(override)) {
    return cloneValue(base)
  }

  const enabled = typeof override.enabled === 'boolean'
    ? override.enabled
    : base.enabled

  const defaultMode = typeof override.defaultMode === 'string' && ENEMY_TARGET_DISTANCE_MODES.includes(override.defaultMode as EnemyTargetDistanceMode)
    ? override.defaultMode as EnemyTargetDistanceMode
    : base.defaultMode

  const modeStrategy = typeof override.modeStrategy === 'string' && ENEMY_TARGET_DISTANCE_MODE_STRATEGIES.includes(override.modeStrategy as EnemyTargetDistanceModeStrategy)
    ? override.modeStrategy as EnemyTargetDistanceModeStrategy
    : (base.modeStrategy ?? 'fixed')

  const modeRules = Array.isArray(override.modeRules)
    ? override.modeRules
      .map((entry) => normalizeDistanceModeRule(entry))
      .filter((entry): entry is EnemyTargetDistanceModeRule => entry !== null)
    : cloneValue(base.modeRules ?? [])

  return {
    enabled,
    defaultMode,
    modeStrategy,
    modeRules,
  }
}
