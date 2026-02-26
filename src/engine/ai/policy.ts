import type {
  EnemyAiCompareOp,
  EnemyAiCondition,
  EnemyCastAiConfig,
  EnemyCastAiConfigInput,
  EnemyCastAiMode,
  EnemyComplexPriorityRule,
  EnemySimpleCastAiConfig,
  EnemySimpleCycleStep,
  EnemyTargetDistanceAiConfig,
  EnemyTargetDistanceModeRule,
  EnemyTargetDistanceMode,
  EnemyTargetDistanceModeStrategy,
  NumericStatKey,
  TagMatchMode,
} from '../../domain/battle/types'

export const ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID = 'gameplay.enemyAiPriorityRecalcIntervalTick'
export const DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK = 3

const ENEMY_CAST_AI_MODES: EnemyCastAiMode[] = ['simple', 'complex']
const ENEMY_TARGET_DISTANCE_MODES: EnemyTargetDistanceMode[] = ['aggressive', 'balanced', 'cautious', 'escape']
const ENEMY_AI_COMPARE_OPS: EnemyAiCompareOp[] = ['>', '>=', '<', '<=', '===', '!==']
const ENEMY_TARGET_DISTANCE_MODE_STRATEGIES: EnemyTargetDistanceModeStrategy[] = ['fixed', 'conditional']

const NUMERIC_STAT_KEYS: NumericStatKey[] = [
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

function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }

  return JSON.parse(JSON.stringify(value)) as T
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  const deduped = new Set<string>()

  for (const item of value) {
    if (typeof item !== 'string') {
      continue
    }

    const normalized = item.trim()

    if (!normalized) {
      continue
    }

    deduped.add(normalized)
  }

  return [...deduped]
}

function normalizeMatchMode(value: unknown): TagMatchMode | undefined {
  return value === 'all' || value === 'any'
    ? value
    : undefined
}

function normalizeSimpleCycleStep(step: unknown): EnemySimpleCycleStep | null {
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

function normalizeSimpleConfig(base: EnemySimpleCastAiConfig, override: unknown): EnemySimpleCastAiConfig {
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

function normalizeCompareOp(value: unknown, fallback: EnemyAiCompareOp): EnemyAiCompareOp {
  return typeof value === 'string' && ENEMY_AI_COMPARE_OPS.includes(value as EnemyAiCompareOp)
    ? value as EnemyAiCompareOp
    : fallback
}

function normalizeNumericStatKey(value: unknown): NumericStatKey | null {
  if (typeof value !== 'string') {
    return null
  }

  return NUMERIC_STAT_KEYS.includes(value as NumericStatKey) ? value as NumericStatKey : null
}

function normalizeCondition(condition: unknown): EnemyAiCondition | null {
  if (!isRecord(condition) || typeof condition.type !== 'string') {
    return null
  }

  if (condition.type === 'always') {
    return { type: 'always' }
  }

  if (condition.type === 'not') {
    const child = normalizeCondition(condition.condition)

    if (!child) {
      return null
    }

    return {
      type: 'not',
      condition: child,
    }
  }

  if (condition.type === 'and' || condition.type === 'or') {
    if (!Array.isArray(condition.conditions)) {
      return null
    }

    const children = condition.conditions
      .map((item) => normalizeCondition(item))
      .filter((item): item is EnemyAiCondition => item !== null)

    if (children.length === 0) {
      return null
    }

    return {
      type: condition.type,
      conditions: children,
    }
  }

  if (condition.type === 'ratio') {
    const scope = condition.scope === 'target' ? 'target' : 'self'
    const resource = condition.resource === 'mp' ? 'mp' : 'hp'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'ratio',
      scope,
      resource,
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'distance') {
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'distance',
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'stat') {
    const stat = normalizeNumericStatKey(condition.stat)

    if (!stat) {
      return null
    }

    const scope = condition.scope === 'target' ? 'target' : 'self'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'stat',
      scope,
      stat,
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'hasStatus') {
    const scope = condition.scope === 'target' ? 'target' : 'self'
    const statusEffectId = typeof condition.statusEffectId === 'string' && condition.statusEffectId.trim()
      ? condition.statusEffectId.trim()
      : undefined
    const tags = normalizeStringArray(condition.tags)

    if (!statusEffectId && tags.length === 0) {
      return null
    }

    const minStacks = typeof condition.minStacks === 'number' && Number.isFinite(condition.minStacks)
      ? Math.max(1, Math.floor(condition.minStacks))
      : undefined

    return {
      type: 'hasStatus',
      scope,
      statusEffectId,
      tags: tags.length > 0 ? tags : undefined,
      matchMode: normalizeMatchMode(condition.matchMode),
      minStacks,
    }
  }

  if (condition.type === 'statusStack') {
    if (typeof condition.statusEffectId !== 'string' || !condition.statusEffectId.trim()) {
      return null
    }

    const scope = condition.scope === 'target' ? 'target' : 'self'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'statusStack',
      scope,
      statusEffectId: condition.statusEffectId.trim(),
      op: normalizeCompareOp(condition.op, '>='),
      value,
    }
  }

  return null
}

function normalizePriorityRule(rule: unknown): EnemyComplexPriorityRule | null {
  if (!isRecord(rule) || typeof rule.type !== 'string') {
    return null
  }

  const selector = isRecord(rule.selector)
    ? {
        skillIds: normalizeStringArray(rule.selector.skillIds),
        skillTags: normalizeStringArray(rule.selector.skillTags),
        matchMode: normalizeMatchMode(rule.selector.matchMode),
      }
    : undefined

  const normalizedSelector = selector
    ? {
        ...(selector.skillIds.length > 0 ? { skillIds: selector.skillIds } : {}),
        ...(selector.skillTags.length > 0 ? { skillTags: selector.skillTags } : {}),
        ...(selector.matchMode ? { matchMode: selector.matchMode } : {}),
      }
    : undefined

  const when = normalizeCondition(rule.when)

  if (rule.type === 'set') {
    const value = typeof rule.value === 'number' && Number.isFinite(rule.value)
      ? rule.value
      : 0

    return {
      type: 'set',
      selector: normalizedSelector,
      when: when ?? undefined,
      value,
    }
  }

  if (rule.type === 'scale') {
    const ratio = typeof rule.ratio === 'number' && Number.isFinite(rule.ratio)
      ? Math.max(0, rule.ratio)
      : 1

    return {
      type: 'scale',
      selector: normalizedSelector,
      when: when ?? undefined,
      ratio,
    }
  }

  return null
}

function normalizeComplexConfig(base: EnemyCastAiConfig['complex'], override: unknown): EnemyCastAiConfig['complex'] {
  if (!isRecord(override)) {
    return cloneValue(base)
  }

  const basePriority = typeof override.basePriority === 'number' && Number.isFinite(override.basePriority)
    ? override.basePriority
    : base.basePriority

  const recalcIntervalTick = typeof override.recalcIntervalTick === 'number' && Number.isFinite(override.recalcIntervalTick)
    ? Math.max(1, Math.floor(override.recalcIntervalTick))
    : base.recalcIntervalTick

  const rules = Array.isArray(override.rules)
    ? override.rules
      .map((rule) => normalizePriorityRule(rule))
      .filter((rule): rule is EnemyComplexPriorityRule => rule !== null)
    : cloneValue(base.rules)

  return {
    basePriority,
    recalcIntervalTick,
    rules,
  }
}

function normalizeDistanceModeRule(rule: unknown): EnemyTargetDistanceModeRule | null {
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

function normalizeDistanceConfig(base: EnemyTargetDistanceAiConfig, override: unknown): EnemyTargetDistanceAiConfig {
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
      .map((rule) => normalizeDistanceModeRule(rule))
      .filter((rule): rule is EnemyTargetDistanceModeRule => rule !== null)
    : cloneValue(base.modeRules ?? [])

  return {
    enabled,
    defaultMode,
    modeStrategy,
    modeRules,
  }
}

export const DEFAULT_ENEMY_CAST_AI_CONFIG: EnemyCastAiConfig = {
  mode: 'simple',
  simple: {
    basicSkillTags: ['basic'],
    cycle: [
      {
        type: 'fixedSkill',
        skillId: 'basic_slash',
      },
      {
        type: 'tagPool',
        tags: ['control', 'debuff'],
        matchMode: 'any',
      },
      {
        type: 'skillIdPool',
        skillIds: ['guard_ice', 'battle_focus'],
      },
    ],
  },
  complex: {
    basePriority: 1,
    recalcIntervalTick: DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
    rules: [
      {
        type: 'set',
        selector: {
          skillIds: ['guard_ice'],
        },
        when: {
          type: 'ratio',
          scope: 'self',
          resource: 'hp',
          op: '<=',
          value: 0.35,
        },
        value: 100,
      },
      {
        type: 'scale',
        selector: {
          skillTags: ['control'],
          matchMode: 'any',
        },
        ratio: 1.5,
      },
    ],
  },
  distance: {
    enabled: false,
    defaultMode: 'balanced',
    modeStrategy: 'fixed',
    modeRules: [],
  },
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
