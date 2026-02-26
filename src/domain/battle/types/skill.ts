import type {
  BattleEventType,
  ChargeState,
  CommandSource,
  EffectDeliveryType,
  MoveActionType,
  SkillEffectType,
  SkillTargetType,
} from '../enums'

import type {
  CharacterId,
  SkillId,
  StatusEffectId,
  TagMatchMode,
} from './base'

export interface MoveAction {
  type: MoveActionType
  distance: number
}

export interface SkillResourceCost {
  hp?: number
  mp?: number
}

export interface SkillDispelConfig {
  mode: 'all' | 'byId' | 'byTags'
  statusEffectIds?: StatusEffectId[]
  tags?: string[]
  matchMode?: TagMatchMode
  maxCount?: number
}

export type SkillEffectWaitPolicy = 'accepted' | 'resolved'

export interface SkillEffectResultRef {
  effectId: string
  path?: string
}

export interface SkillEffect {
  id: string
  type: SkillEffectType
  eventType: BattleEventType
  delivery?: EffectDeliveryType
  power?: number
  basePower?: number
  scalingFormula?: string
  hitRateBonus?: number
  statusEffectId?: StatusEffectId
  moveAction?: MoveAction
  tags?: string[]
  dispel?: SkillDispelConfig
  skillId?: SkillId
  distanceDelta?: number
  delta?: number
  payload?: Record<string, unknown>
  executorId?: string
  continueOnFail?: boolean
  waitPolicy?: SkillEffectWaitPolicy
  resultRefs?: Record<string, SkillEffectResultRef>
}

export type SkillBattleOutcomeOnCastComplete = 'escape'

export interface Skill {
  id: SkillId
  name: string
  description?: string
  iconId?: string
  tags: string[]
  priority?: number
  minRange: number
  maxRange: number
  cooldownTick: number
  castTimeTick: number
  recoveryTick: number
  canMoveWhileCast: boolean
  targetType: SkillTargetType
  cost: SkillResourceCost
  effects: SkillEffect[]
  battleOutcomeOnCastComplete?: SkillBattleOutcomeOnCastComplete
}

export interface Command {
  casterId: CharacterId
  skillId: SkillId
  targetIds: CharacterId[]
  issuedAtTick: number
  source: CommandSource
}

export interface IssueCommandPayload {
  casterId: CharacterId
  skillId: SkillId
  targetIds: CharacterId[]
  source?: CommandSource
}

export interface SkillEffectResultError {
  code: string
  detail: string
}

export interface SkillEffectResultSummary {
  allSuccess: boolean
  anySuccess: boolean
  successCount: number
  failCount: number
  totalAmount: number
}

export interface SkillEffectPerTargetSuccess<TData extends object = Record<string, unknown>> {
  targetId: CharacterId
  success: true
  amount?: number
  data?: TData
}

export interface SkillEffectPerTargetFailure {
  targetId: CharacterId
  success: false
  error: SkillEffectResultError
}

export type SkillEffectPerTargetResult<TData extends object = Record<string, unknown>> =
  | SkillEffectPerTargetSuccess<TData>
  | SkillEffectPerTargetFailure

export interface EffectAcceptedResult {
  stage: 'accepted'
  effectId: string
  type: SkillEffectType
  success: boolean
  data?: Record<string, unknown>
  error?: SkillEffectResultError
}

export interface EffectResolvedResultBase<
  TType extends SkillEffectType,
  TData extends object,
> {
  stage: 'resolved'
  effectId: string
  type: TType
  success: boolean
  data: TData
  error?: SkillEffectResultError
}

export interface DamageEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ damage: number }>[]
  summary: SkillEffectResultSummary
}

export interface HealEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ heal: number }>[]
  summary: SkillEffectResultSummary
}

export interface ApplyStatusEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{
    statusEffectId: StatusEffectId
    statusName: string
    refreshed: boolean
    stacked: boolean
    stackCount: number
  }>[]
  summary: SkillEffectResultSummary
}

export interface RemoveStatusEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{
    removedStatusEffectId: StatusEffectId
    removedStatusName: string
  }>[]
  summary: SkillEffectResultSummary
}

export interface DispelStatusEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{
    removedCount: number
    removedStatusEffectIds: StatusEffectId[]
    removedStatusNames: string[]
  }>[]
  summary: SkillEffectResultSummary
}

export interface InterruptEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ interrupted: boolean }>[]
  summary: SkillEffectResultSummary
}

export interface MoveEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ distance: number }>[]
  summary: SkillEffectResultSummary
}

export interface MoveSelfEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; from: number; to: number }>[]
  summary: SkillEffectResultSummary
}

export interface MoveEnemyEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; from: number; to: number }>[]
  summary: SkillEffectResultSummary
}

export interface AdjustActionGaugeEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{
    requestedDelta: number
    appliedDelta: number
    beforeGauge: number
    afterGauge: number
    beforeChargeState: ChargeState
    afterChargeState: ChargeState
  }>[]
  summary: SkillEffectResultSummary
}

export interface AdjustMoveGaugeEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; beforeGauge: number; afterGauge: number }>[]
  summary: SkillEffectResultSummary
}

export interface LearnSkillEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ skillId: SkillId; skillName: string }>[]
  summary: SkillEffectResultSummary
}

export interface ForgetSkillEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<{ skillId: SkillId; skillName: string; interrupted: boolean }>[]
  summary: SkillEffectResultSummary
}

export type DamageEffectResolvedResult = EffectResolvedResultBase<'damage', DamageEffectResolvedData>
export type HealEffectResolvedResult = EffectResolvedResultBase<'heal', HealEffectResolvedData>
export type ApplyStatusEffectResolvedResult = EffectResolvedResultBase<'applyStatus', ApplyStatusEffectResolvedData>
export interface CustomEffectResolvedData {
  perTarget: SkillEffectPerTargetResult<Record<string, unknown>>[]
  summary: SkillEffectResultSummary
}

export type RemoveStatusEffectResolvedResult = EffectResolvedResultBase<'removeStatus', RemoveStatusEffectResolvedData>
export type DispelStatusEffectResolvedResult = EffectResolvedResultBase<'dispelStatus', DispelStatusEffectResolvedData>
export type InterruptEffectResolvedResult = EffectResolvedResultBase<'interrupt', InterruptEffectResolvedData>
export type MoveEffectResolvedResult = EffectResolvedResultBase<'move', MoveEffectResolvedData>
export type MoveSelfEffectResolvedResult = EffectResolvedResultBase<'moveSelf', MoveSelfEffectResolvedData>
export type MoveEnemyEffectResolvedResult = EffectResolvedResultBase<'moveEnemy', MoveEnemyEffectResolvedData>
export type AdjustActionGaugeEffectResolvedResult = EffectResolvedResultBase<'adjustActionGauge', AdjustActionGaugeEffectResolvedData>
export type AdjustMoveGaugeEffectResolvedResult = EffectResolvedResultBase<'adjustMoveGauge', AdjustMoveGaugeEffectResolvedData>
export type LearnSkillEffectResolvedResult = EffectResolvedResultBase<'learnSkill', LearnSkillEffectResolvedData>
export type ForgetSkillEffectResolvedResult = EffectResolvedResultBase<'forgetSkill', ForgetSkillEffectResolvedData>
export type CustomEffectResolvedResult = EffectResolvedResultBase<'custom', CustomEffectResolvedData>

export type SkillEffectResolvedResult =
  | DamageEffectResolvedResult
  | HealEffectResolvedResult
  | ApplyStatusEffectResolvedResult
  | RemoveStatusEffectResolvedResult
  | DispelStatusEffectResolvedResult
  | InterruptEffectResolvedResult
  | MoveEffectResolvedResult
  | MoveSelfEffectResolvedResult
  | MoveEnemyEffectResolvedResult
  | AdjustActionGaugeEffectResolvedResult
  | AdjustMoveGaugeEffectResolvedResult
  | LearnSkillEffectResolvedResult
  | ForgetSkillEffectResolvedResult
  | CustomEffectResolvedResult

export type SkillEffectResult = EffectAcceptedResult | SkillEffectResolvedResult

export interface SkillCastAggregateSummary {
  allSuccess: boolean
  anySuccess: boolean
  successCount: number
  failCount: number
  totalAmount: number
}

export interface SkillCastAggregateResult {
  castSessionId: string
  casterId: CharacterId
  skillId: SkillId
  summary: SkillCastAggregateSummary
  resultsByEffectId: Record<string, SkillEffectResult>
  orderedResults: SkillEffectResult[]
}
