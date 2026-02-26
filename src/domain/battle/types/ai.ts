import type {
  NumericStatKey,
  SkillId,
  TagMatchMode,
} from './base'

export type EnemyCastAiMode = 'simple' | 'complex'

export type EnemyAiCompareOp = '>' | '>=' | '<' | '<=' | '===' | '!=='

export type EnemyAiConditionScope = 'self' | 'target'

export interface EnemySimpleFixedSkillStep {
  type: 'fixedSkill'
  skillId: SkillId
}

export interface EnemySimpleSkillIdPoolStep {
  type: 'skillIdPool'
  skillIds: SkillId[]
}

export interface EnemySimpleTagPoolStep {
  type: 'tagPool'
  tags: string[]
  matchMode?: TagMatchMode
}

export type EnemySimpleCycleStep =
  | EnemySimpleFixedSkillStep
  | EnemySimpleSkillIdPoolStep
  | EnemySimpleTagPoolStep

export interface EnemySimpleCastAiConfig {
  cycle: EnemySimpleCycleStep[]
  basicSkillTags: string[]
}

export interface EnemyAiAlwaysCondition {
  type: 'always'
}

export interface EnemyAiNotCondition {
  type: 'not'
  condition: EnemyAiCondition
}

export interface EnemyAiAndCondition {
  type: 'and'
  conditions: EnemyAiCondition[]
}

export interface EnemyAiOrCondition {
  type: 'or'
  conditions: EnemyAiCondition[]
}

export interface EnemyAiRatioCondition {
  type: 'ratio'
  scope: EnemyAiConditionScope
  resource: 'hp' | 'mp'
  op: EnemyAiCompareOp
  value: number
}

export interface EnemyAiDistanceCondition {
  type: 'distance'
  op: EnemyAiCompareOp
  value: number
}

export interface EnemyAiStatusCondition {
  type: 'hasStatus'
  scope: EnemyAiConditionScope
  statusEffectId?: string
  tags?: string[]
  matchMode?: TagMatchMode
  minStacks?: number
}

export interface EnemyAiStatusStackCondition {
  type: 'statusStack'
  scope: EnemyAiConditionScope
  statusEffectId: string
  op: EnemyAiCompareOp
  value: number
}

export interface EnemyAiStatCondition {
  type: 'stat'
  scope: EnemyAiConditionScope
  stat: NumericStatKey
  op: EnemyAiCompareOp
  value: number
}

export type EnemyAiCondition =
  | EnemyAiAlwaysCondition
  | EnemyAiNotCondition
  | EnemyAiAndCondition
  | EnemyAiOrCondition
  | EnemyAiRatioCondition
  | EnemyAiDistanceCondition
  | EnemyAiStatusCondition
  | EnemyAiStatusStackCondition
  | EnemyAiStatCondition

export interface EnemyComplexRuleSelector {
  skillIds?: SkillId[]
  skillTags?: string[]
  matchMode?: TagMatchMode
}

export interface EnemyComplexSetPriorityRule {
  type: 'set'
  selector?: EnemyComplexRuleSelector
  when?: EnemyAiCondition
  value: number
}

export interface EnemyComplexScalePriorityRule {
  type: 'scale'
  selector?: EnemyComplexRuleSelector
  when?: EnemyAiCondition
  ratio: number
}

export type EnemyComplexPriorityRule =
  | EnemyComplexSetPriorityRule
  | EnemyComplexScalePriorityRule

export interface EnemyComplexCastAiConfig {
  basePriority: number
  recalcIntervalTick?: number
  rules: EnemyComplexPriorityRule[]
}

export type EnemyTargetDistanceMode = 'aggressive' | 'balanced' | 'cautious' | 'escape'

export type EnemyTargetDistanceModeStrategy = 'fixed' | 'conditional'

export interface EnemyTargetDistanceModeRule {
  when: EnemyAiCondition
  mode: EnemyTargetDistanceMode
}

export interface EnemyTargetDistanceAiConfig {
  enabled: boolean
  defaultMode: EnemyTargetDistanceMode
  modeStrategy?: EnemyTargetDistanceModeStrategy
  modeRules?: EnemyTargetDistanceModeRule[]
}

export interface EnemyCastAiConfig {
  mode: EnemyCastAiMode
  simple: EnemySimpleCastAiConfig
  complex: EnemyComplexCastAiConfig
  distance: EnemyTargetDistanceAiConfig
}

export interface EnemyCastAiConfigOverride {
  mode?: EnemyCastAiMode
  simple?: Partial<EnemySimpleCastAiConfig>
  complex?: Partial<EnemyComplexCastAiConfig>
  distance?: Partial<EnemyTargetDistanceAiConfig>
}

export type EnemyCastAiConfigInput = EnemyCastAiConfig | EnemyCastAiConfigOverride | null | undefined
