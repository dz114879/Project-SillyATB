import type {
  EnemyAiCompareOp,
  EnemyCastAiMode,
  EnemyTargetDistanceMode,
  EnemyTargetDistanceModeStrategy,
  NumericStatKey,
} from '../../../domain/battle/types'

export const ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID = 'gameplay.enemyAiPriorityRecalcIntervalTick'
export const DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK = 3

export const ENEMY_CAST_AI_MODES: EnemyCastAiMode[] = ['simple', 'complex']

export const ENEMY_TARGET_DISTANCE_MODES: EnemyTargetDistanceMode[] = [
  'aggressive',
  'balanced',
  'cautious',
  'escape',
]

export const ENEMY_AI_COMPARE_OPS: EnemyAiCompareOp[] = ['>', '>=', '<', '<=', '===', '!==']

export const ENEMY_TARGET_DISTANCE_MODE_STRATEGIES: EnemyTargetDistanceModeStrategy[] = ['fixed', 'conditional']

export const NUMERIC_STAT_KEYS: NumericStatKey[] = [
  'HP',
  'MP',
  'maxHP',
  'maxMP',
  'SPD',
  'ATK',
  'DEF',
  'AGI',
  'HIT',
  'reach',
  'moveSpeed',
  'defenseEfficiency',
]
