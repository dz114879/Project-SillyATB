import { matchTagsByRule } from '../../domain/battle/tagMatch'
import type {
  Character,
  FieldState,
  Skill,
  SkillId,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EnemyAiDecisionCache } from '../runtime/enemyAiRuntime'
import type {
  EnemyComplexCastAiConfig,
  EnemyComplexRuleSelector,
} from './types'
import { evaluateEnemyAiCondition } from './conditionEvaluator'
import { resolveSelectionAvailability } from './availability'
import { pickRandomItem, pickWeightedRandomItem } from './random'
import { resolvePrimaryTarget } from './targetResolver'

const PRIORITY_MIN = 0
const PRIORITY_MAX = 100

function clampPriority(value: number): number {
  if (!Number.isFinite(value)) {
    return PRIORITY_MIN
  }

  return Math.max(PRIORITY_MIN, Math.min(PRIORITY_MAX, value))
}

function matchesRuleSelector(skill: Skill, selector: EnemyComplexRuleSelector | undefined): boolean {
  if (!selector) {
    return true
  }

  if (selector.skillIds && selector.skillIds.length > 0 && !selector.skillIds.includes(skill.id)) {
    return false
  }

  if (selector.skillTags && selector.skillTags.length > 0) {
    if (!matchTagsByRule(skill.tags, {
      tags: selector.skillTags,
      matchMode: selector.matchMode ?? 'any',
    })) {
      return false
    }
  }

  return true
}

function readPriorityRecalcIntervalTick(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 3
  }

  const normalized = Math.floor(value)
  return Math.max(1, normalized)
}

function resolveBasePriority(skill: Skill, config: EnemyComplexCastAiConfig): number {
  const rawPriority = typeof skill.priority === 'number' ? skill.priority : config.basePriority
  return clampPriority(rawPriority)
}

function recomputePriorities(
  caster: Character,
  participants: Character[],
  availableSkills: Skill[],
  config: EnemyComplexCastAiConfig,
): Record<SkillId, number> {
  const primaryTarget = resolvePrimaryTarget(participants, caster)
  const priorityMap: Record<SkillId, number> = {}

  for (const skill of caster.skillList) {
    priorityMap[skill.id] = PRIORITY_MIN
  }

  for (const skill of availableSkills) {
    priorityMap[skill.id] = resolveBasePriority(skill, config)
  }

  for (const rule of config.rules) {
    if (!evaluateEnemyAiCondition(rule.when, { caster, primaryTarget })) {
      continue
    }

    for (const skill of availableSkills) {
      if (!matchesRuleSelector(skill, rule.selector)) {
        continue
      }

      const currentPriority = priorityMap[skill.id] ?? PRIORITY_MIN

      if (rule.type === 'set') {
        priorityMap[skill.id] = clampPriority(rule.value)
        continue
      }

      const ratio = Number.isFinite(rule.ratio) ? Math.max(0, rule.ratio) : 1
      priorityMap[skill.id] = clampPriority(currentPriority * ratio)
    }
  }

  return priorityMap
}

export interface ComplexPrioritySnapshotEntry {
  skillId: SkillId
  priority: number
  weight: number
}

export interface ComplexPrioritySnapshot {
  priorityMap: Record<SkillId, number>
  forcedSkillIds: SkillId[]
  weightedSkills: ComplexPrioritySnapshotEntry[]
}

function buildComplexPrioritySnapshot(
  caster: Character,
  availableSkills: Skill[],
  cachedPriorities: Record<SkillId, number>,
  config: EnemyComplexCastAiConfig,
): ComplexPrioritySnapshot {
  const priorityMap: Record<SkillId, number> = {}

  for (const skill of caster.skillList) {
    priorityMap[skill.id] = clampPriority(cachedPriorities[skill.id] ?? PRIORITY_MIN)
  }

  const weightedCandidates = availableSkills
    .map((skill) => {
      return {
        skillId: skill.id,
        priority: clampPriority(cachedPriorities[skill.id] ?? resolveBasePriority(skill, config)),
      }
    })
    .filter((entry) => entry.priority > PRIORITY_MIN)

  const forcedPool = weightedCandidates.filter((entry) => entry.priority === PRIORITY_MAX)

  if (forcedPool.length > 0) {
    const forcedWeight = 1 / forcedPool.length

    return {
      priorityMap,
      forcedSkillIds: forcedPool.map((entry) => entry.skillId),
      weightedSkills: forcedPool.map((entry) => ({
        skillId: entry.skillId,
        priority: entry.priority,
        weight: forcedWeight,
      })),
    }
  }

  const totalPriority = weightedCandidates.reduce((sum, entry) => sum + entry.priority, 0)

  return {
    priorityMap,
    forcedSkillIds: [],
    weightedSkills: totalPriority > 0
      ? weightedCandidates.map((entry) => ({
        skillId: entry.skillId,
        priority: entry.priority,
        weight: entry.priority / totalPriority,
      }))
      : [],
  }
}

export interface ComplexCastDecisionSelectedResult {
  type: 'selected'
  skill: Skill
  priority: number
  fromForcedPool: boolean
  usedCachedPriorities: boolean
  prioritySnapshot: ComplexPrioritySnapshot
}

export interface ComplexCastDecisionStandbyResult {
  type: 'standby'
  reason: string
  usedCachedPriorities: boolean
  prioritySnapshot: ComplexPrioritySnapshot
}

export type ComplexCastDecisionResult = ComplexCastDecisionSelectedResult | ComplexCastDecisionStandbyResult

export interface ResolveComplexCastDecisionOptions {
  participants: Character[]
  caster: Character
  config: EnemyComplexCastAiConfig
  cache: EnemyAiDecisionCache
  currentTick: number
  priorityRecalcIntervalTick?: number
  forceRefreshPriorities?: boolean
  random: () => number
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export function resolveComplexCastDecision(options: ResolveComplexCastDecisionOptions): ComplexCastDecisionResult {
  const availableSkills = options.caster.skillList.filter((skill) => {
    const availability = resolveSelectionAvailability(
      options.caster,
      skill,
      options.fieldState,
      options.getSettingValue,
    )
    return availability.ok
  })

  if (availableSkills.length === 0) {
    return {
      type: 'standby',
      reason: '无可用于复杂优先级计算的技能。',
      usedCachedPriorities: false,
      prioritySnapshot: {
        priorityMap: Object.fromEntries(options.caster.skillList.map((skill) => [skill.id, PRIORITY_MIN])),
        forcedSkillIds: [],
        weightedSkills: [],
      },
    }
  }

  const recalcIntervalTick = readPriorityRecalcIntervalTick(
    options.priorityRecalcIntervalTick ?? options.config.recalcIntervalTick,
  )

  const hasCache = !!options.cache.complex.cachedPriorities && options.cache.complex.lastPriorityTick !== null
  const shouldRecompute =
    options.forceRefreshPriorities
    || !hasCache
    || (options.currentTick - (options.cache.complex.lastPriorityTick ?? 0)) >= recalcIntervalTick

  if (shouldRecompute) {
    options.cache.complex.cachedPriorities = recomputePriorities(
      options.caster,
      options.participants,
      availableSkills,
      options.config,
    )
    options.cache.complex.lastPriorityTick = options.currentTick
  }

  const usedCachedPriorities = !shouldRecompute
  const cachedPriorities = options.cache.complex.cachedPriorities ?? {}
  const prioritySnapshot = buildComplexPrioritySnapshot(
    options.caster,
    availableSkills,
    cachedPriorities,
    options.config,
  )

  if (prioritySnapshot.weightedSkills.length === 0) {
    return {
      type: 'standby',
      reason: '复杂优先级均为 0，进入待命。',
      usedCachedPriorities,
      prioritySnapshot,
    }
  }

  const availableSkillMap = new Map(availableSkills.map((skill) => [skill.id, skill]))

  if (prioritySnapshot.forcedSkillIds.length > 0) {
    const forcedEntries = prioritySnapshot.weightedSkills
      .map((entry) => ({
        skill: availableSkillMap.get(entry.skillId),
        priority: entry.priority,
      }))
      .filter((entry): entry is { skill: Skill; priority: number } => entry.skill !== undefined)

    const selected = pickRandomItem(forcedEntries, options.random)

    if (!selected) {
      return {
        type: 'standby',
        reason: '复杂优先级 100 池为空，进入待命。',
        usedCachedPriorities,
        prioritySnapshot,
      }
    }

    return {
      type: 'selected',
      skill: selected.skill,
      priority: selected.priority,
      fromForcedPool: true,
      usedCachedPriorities,
      prioritySnapshot,
    }
  }

  const weightedPool = prioritySnapshot.weightedSkills
    .map((entry) => {
      const skill = availableSkillMap.get(entry.skillId)

      if (!skill) {
        return null
      }

      return {
        item: {
          skill,
          priority: entry.priority,
        },
        weight: entry.weight,
      }
    })
    .filter((entry): entry is { item: { skill: Skill; priority: number }; weight: number } => entry !== null)

  const selectedByWeight = pickWeightedRandomItem(weightedPool, options.random)

  if (!selectedByWeight) {
    return {
      type: 'standby',
      reason: '复杂优先级归一化抽样失败，进入待命。',
      usedCachedPriorities,
      prioritySnapshot,
    }
  }

  return {
    type: 'selected',
    skill: selectedByWeight.skill,
    priority: selectedByWeight.priority,
    fromForcedPool: false,
    usedCachedPriorities,
    prioritySnapshot,
  }
}
