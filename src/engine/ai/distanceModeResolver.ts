import type {
  Character,
  EnemyTargetDistanceAiConfig,
  EnemyTargetDistanceMode,
  EnemyTargetDistanceModeStrategy,
} from '../../domain/battle/types'
import { evaluateEnemyAiCondition } from './conditionEvaluator'
import { resolvePrimaryTarget } from './targetResolver'

export interface ResolveDistanceModeOptions {
  participants: Character[]
  caster: Character
  config: EnemyTargetDistanceAiConfig
}

export interface ResolvedEnemyDistanceMode {
  enabled: boolean
  mode: EnemyTargetDistanceMode
  modeStrategy: EnemyTargetDistanceModeStrategy
  matchedRuleIndex: number | null
}

export function resolveEnemyDistanceMode(options: ResolveDistanceModeOptions): ResolvedEnemyDistanceMode {
  const modeStrategy: EnemyTargetDistanceModeStrategy = options.config.modeStrategy ?? 'fixed'

  if (!options.config.enabled) {
    return {
      enabled: false,
      mode: options.config.defaultMode,
      modeStrategy,
      matchedRuleIndex: null,
    }
  }

  if (modeStrategy === 'fixed') {
    return {
      enabled: true,
      mode: options.config.defaultMode,
      modeStrategy,
      matchedRuleIndex: null,
    }
  }

  const primaryTarget = resolvePrimaryTarget(options.participants, options.caster)
  const modeRules = options.config.modeRules ?? []

  for (let index = 0; index < modeRules.length; index += 1) {
    const rule = modeRules[index]

    if (!rule) {
      continue
    }

    if (!evaluateEnemyAiCondition(rule.when, { caster: options.caster, primaryTarget })) {
      continue
    }

    return {
      enabled: true,
      mode: rule.mode,
      modeStrategy,
      matchedRuleIndex: index,
    }
  }

  return {
    enabled: true,
    mode: options.config.defaultMode,
    modeStrategy,
    matchedRuleIndex: null,
  }
}
