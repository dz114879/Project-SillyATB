import type {
  EnemyTargetDistanceMode,
  EnemyTargetDistanceModeStrategy,
  SkillId,
} from '../../domain/battle/types'

export interface EnemyAiPriorityCache {
  cachedPriorities: Record<SkillId, number> | null
  lastPriorityTick: number | null
}

export interface EnemyAiSimpleCycleCache {
  cycleIndex: number
  preselectedSkillId: SkillId | null
}

export interface EnemyAiSignals {
  initialized: boolean
  wasReady: boolean
  lastSkillSignature: string
  lastPrimaryTargetId: number | null
}

export interface EnemyAiDistanceDecisionCache {
  enabled: boolean
  mode: EnemyTargetDistanceMode | null
  modeStrategy: EnemyTargetDistanceModeStrategy | null
  matchedRuleIndex: number | null
  decisionSource: string | null
  rawTargetRange: number | null
  normalizedTargetRange: number | null
  applied: boolean
  decidedAtTick: number | null
}

export interface EnemyAiDecisionCache {
  simple: EnemyAiSimpleCycleCache
  complex: EnemyAiPriorityCache
  reserved: {
    distanceDecision: EnemyAiDistanceDecisionCache
  }
  signals: EnemyAiSignals
}

function createDefaultDistanceDecisionCache(): EnemyAiDistanceDecisionCache {
  return {
    enabled: false,
    mode: null,
    modeStrategy: null,
    matchedRuleIndex: null,
    decisionSource: null,
    rawTargetRange: null,
    normalizedTargetRange: null,
    applied: false,
    decidedAtTick: null,
  }
}

export interface EnemyAiRuntime {
  getCache: (casterId: number) => EnemyAiDecisionCache
  clearCache: (casterId: number) => void
  invalidateComplexPriorities: (casterId: number) => void
  reset: () => void
}

function createDefaultCache(): EnemyAiDecisionCache {
  return {
    simple: {
      cycleIndex: 0,
      preselectedSkillId: null,
    },
    complex: {
      cachedPriorities: null,
      lastPriorityTick: null,
    },
    reserved: {
      distanceDecision: createDefaultDistanceDecisionCache(),
    },
    signals: {
      initialized: false,
      wasReady: false,
      lastSkillSignature: '',
      lastPrimaryTargetId: null,
    },
  }
}

export function createEnemyAiRuntime(): EnemyAiRuntime {
  const cacheMap = new Map<number, EnemyAiDecisionCache>()

  const getCache = (casterId: number): EnemyAiDecisionCache => {
    const existing = cacheMap.get(casterId)

    if (existing) {
      return existing
    }

    const created = createDefaultCache()
    cacheMap.set(casterId, created)
    return created
  }

  return {
    getCache,
    clearCache(casterId) {
      cacheMap.set(casterId, createDefaultCache())
    },
    invalidateComplexPriorities(casterId) {
      const cache = getCache(casterId)
      cache.complex.cachedPriorities = null
      cache.complex.lastPriorityTick = null
    },
    reset() {
      cacheMap.clear()
    },
  }
}
