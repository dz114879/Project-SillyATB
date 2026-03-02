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
  EnemySimpleCastAiConfig,
  EnemySimpleCycleStep,
} from './types'
import {
  resolveSelectionAvailability,
} from './availability'
import {
  createRandomOrderIndices,
} from './random'

type SimpleSelectionSource = 'preselected' | 'cycle_pool' | 'fallback_basic'

export interface SimpleCastPlanSelectedResult {
  type: 'selected'
  skill: Skill
  source: SimpleSelectionSource
  preselectedInvalidated: boolean
}

export interface SimpleCastPlanStandbyResult {
  type: 'standby'
  reason: string
  preselectedInvalidated: boolean
}

export type SimpleCastPlanResult = SimpleCastPlanSelectedResult | SimpleCastPlanStandbyResult

interface SelectSkillFromStepOptions {
  caster: Character
  config: EnemySimpleCastAiConfig
  step: EnemySimpleCycleStep | null
  random: () => number
}

function dedupeSkillsById(skills: Skill[]): Skill[] {
  const seen = new Set<SkillId>()
  const deduped: Skill[] = []

  for (const skill of skills) {
    if (seen.has(skill.id)) {
      continue
    }

    deduped.push(skill)
    seen.add(skill.id)
  }

  return deduped
}

function resolveSkillsFromStep(caster: Character, step: EnemySimpleCycleStep | null): Skill[] {
  if (!step) {
    return []
  }

  if (step.type === 'fixedSkill') {
    const skill = caster.skillList.find((item) => item.id === step.skillId)
    return skill ? [skill] : []
  }

  if (step.type === 'skillIdPool') {
    const skillMap = new Map(caster.skillList.map((skill) => [skill.id, skill]))

    return dedupeSkillsById(
      step.skillIds
        .map((skillId) => skillMap.get(skillId))
        .filter((skill): skill is Skill => skill !== undefined),
    )
  }

  return dedupeSkillsById(
    caster.skillList.filter((skill) => {
      return matchTagsByRule(skill.tags, {
        tags: step.tags,
        matchMode: step.matchMode ?? 'any',
      })
    }),
  )
}

function resolveBasicSkills(caster: Character, config: EnemySimpleCastAiConfig): Skill[] {
  if (config.basicSkillTags.length === 0) {
    return []
  }

  return dedupeSkillsById(
    caster.skillList.filter((skill) => {
      return matchTagsByRule(skill.tags, {
        tags: config.basicSkillTags,
        matchMode: 'any',
      })
    }),
  )
}

function pickAvailableSkillFromPool(
  caster: Character,
  pool: Skill[],
  random: () => number,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): Skill | null {
  if (pool.length === 0) {
    return null
  }

  const randomOrder = createRandomOrderIndices(pool.length, random)

  for (const index of randomOrder) {
    const candidate = pool[index]

    if (!candidate) {
      continue
    }

    const availability = resolveSelectionAvailability(caster, candidate, fieldState, getSettingValue)

    if (!availability.ok) {
      continue
    }

    return candidate
  }

  return null
}

function normalizeCycleIndex(cycleIndex: number, cycleLength: number): number {
  if (cycleLength <= 0) {
    return 0
  }

  const normalized = Math.floor(cycleIndex)

  if (Number.isNaN(normalized)) {
    return 0
  }

  const result = normalized % cycleLength
  return result >= 0 ? result : result + cycleLength
}

function selectSkillFromStep(
  options: SelectSkillFromStepOptions & {
    fieldState?: FieldState | null
    getSettingValue?: (settingId: string) => BattleSettingValue | undefined
  },
): {
  skill: Skill | null
  source: 'cycle_pool' | 'fallback_basic'
} {
  const cyclePool = resolveSkillsFromStep(options.caster, options.step)
  const cyclePoolPicked = pickAvailableSkillFromPool(
    options.caster,
    cyclePool,
    options.random,
    options.fieldState,
    options.getSettingValue,
  )

  if (cyclePoolPicked) {
    return {
      skill: cyclePoolPicked,
      source: 'cycle_pool',
    }
  }

  const basicPool = resolveBasicSkills(options.caster, options.config)
  const basicPicked = pickAvailableSkillFromPool(
    options.caster,
    basicPool,
    options.random,
    options.fieldState,
    options.getSettingValue,
  )

  if (basicPicked) {
    return {
      skill: basicPicked,
      source: 'fallback_basic',
    }
  }

  return {
    skill: null,
    source: 'cycle_pool',
  }
}

export interface PlanSimpleCastSkillOptions {
  caster: Character
  config: EnemySimpleCastAiConfig
  cache: EnemyAiDecisionCache
  random: () => number
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export function planSimpleCastSkill(options: PlanSimpleCastSkillOptions): SimpleCastPlanResult {
  const cycleLength = options.config.cycle.length

  if (cycleLength <= 0) {
    return {
      type: 'standby',
      reason: 'simple cycle 为空。',
      preselectedInvalidated: false,
    }
  }

  const cycleIndex = normalizeCycleIndex(options.cache.simple.cycleIndex, cycleLength)
  options.cache.simple.cycleIndex = cycleIndex

  const currentStep = options.config.cycle[cycleIndex] ?? null
  const currentStepPool = resolveSkillsFromStep(options.caster, currentStep)

  let preselectedInvalidated = false

  if (options.cache.simple.preselectedSkillId) {
    const preselected = options.caster.skillList.find((skill) => skill.id === options.cache.simple.preselectedSkillId)

    if (preselected && currentStepPool.some((skill) => skill.id === preselected.id)) {
      const availability = resolveSelectionAvailability(
        options.caster,
        preselected,
        options.fieldState,
        options.getSettingValue,
      )

      if (availability.ok) {
        return {
          type: 'selected',
          skill: preselected,
          source: 'preselected',
          preselectedInvalidated,
        }
      }
    }

    options.cache.simple.preselectedSkillId = null
    preselectedInvalidated = true
  }

  const selected = selectSkillFromStep({
    caster: options.caster,
    config: options.config,
    step: currentStep,
    random: options.random,
    fieldState: options.fieldState,
    getSettingValue: options.getSettingValue,
  })

  if (!selected.skill) {
    return {
      type: 'standby',
      reason: '当前循环步与 basic 池均无可选技能。',
      preselectedInvalidated,
    }
  }

  return {
    type: 'selected',
    skill: selected.skill,
    source: selected.source,
    preselectedInvalidated,
  }
}

export interface CommitSimpleCycleProgressOptions {
  caster: Character
  config: EnemySimpleCastAiConfig
  cache: EnemyAiDecisionCache
  random: () => number
}

export function commitSimpleCycleProgress(options: CommitSimpleCycleProgressOptions): void {
  const cycleLength = options.config.cycle.length

  if (cycleLength <= 0) {
    options.cache.simple.cycleIndex = 0
    options.cache.simple.preselectedSkillId = null
    return
  }

  const nextIndex = normalizeCycleIndex(options.cache.simple.cycleIndex + 1, cycleLength)
  options.cache.simple.cycleIndex = nextIndex

  const nextStep = options.config.cycle[nextIndex] ?? null
  const preselection = selectSkillFromStep({
    caster: options.caster,
    config: options.config,
    step: nextStep,
    random: options.random,
  })

  options.cache.simple.preselectedSkillId = preselection.skill?.id ?? null
}
