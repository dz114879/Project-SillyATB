import type { Character, EnemyCastAiConfig } from '../../domain/battle/types'

import {
  DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
  DEFAULT_ENEMY_CAST_AI_CONFIG,
  ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID,
  normalizeEnemyCastAiConfig,
} from './policy'

export {
  DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
  DEFAULT_ENEMY_CAST_AI_CONFIG,
  ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID,
  normalizeEnemyCastAiConfig,
}

/**
 * @deprecated 请改用 participant.ai + normalizeEnemyCastAiConfig。
 */
export function resolveEnemyCastAiConfig(caster: Pick<Character, 'ai'>): EnemyCastAiConfig {
  return normalizeEnemyCastAiConfig(caster.ai)
}
