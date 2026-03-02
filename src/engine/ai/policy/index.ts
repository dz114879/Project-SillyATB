import type {
  EnemyCastAiConfig,
  EnemyCastAiConfigInput,
  EnemyCastAiMode,
} from '../../../domain/battle/types'

import {
  DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
  ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID,
  ENEMY_CAST_AI_MODES,
} from './constants'
import { DEFAULT_ENEMY_CAST_AI_CONFIG } from './defaultConfig'
import { normalizeComplexConfig } from './normalizeComplexConfig'
import { normalizeDistanceConfig } from './normalizeDistanceConfig'
import { normalizeSimpleConfig } from './normalizeSimpleConfig'
import {
  cloneValue,
  isRecord,
} from './shared'

export {
  DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
  DEFAULT_ENEMY_CAST_AI_CONFIG,
  ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID,
}

export function normalizeEnemyCastAiConfig(input: EnemyCastAiConfigInput): EnemyCastAiConfig {
  const base = DEFAULT_ENEMY_CAST_AI_CONFIG

  if (!isRecord(input)) {
    return cloneValue(base)
  }

  const mode = typeof input.mode === 'string' && ENEMY_CAST_AI_MODES.includes(input.mode as EnemyCastAiMode)
    ? input.mode as EnemyCastAiMode
    : base.mode

  return {
    mode,
    simple: normalizeSimpleConfig(base.simple, input.simple),
    complex: normalizeComplexConfig(base.complex, input.complex),
    distance: normalizeDistanceConfig(base.distance, input.distance),
  }
}
