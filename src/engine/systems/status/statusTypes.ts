import type {
  BattleLogMeta,
  Character,
  FieldState,
  StatusEffect,
  StatusEffectId,
  StatusExpireReason,
  StatusOnExpireTrigger,
} from '../../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import type { EffectSourceInstance } from '../effects/effectSources'

export type StatusDecayReason = Exclude<StatusExpireReason, 'removed'>

export interface StatusDecayEntry {
  participant: Character
  statusEffect: StatusEffect
  reason: StatusDecayReason
}

export interface StatusPeriodicExecutionEntry {
  participant: Character
  source: EffectSourceInstance
  effect: 'damage' | 'heal'
  value: number
  previousHP: number
  currentHP: number
}

export interface TickStatusEffectsContext {
  participants: Character[]
}

export interface ExecutePeriodicStatusEffectsContext {
  participants: Character[]
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface ConsumeActionStatusEffectsContext {
  participant: Character
  includeStatusIds?: Set<StatusEffectId>
}

export interface ConsumeEnemyActionStatusEffectsContext {
  participants: Character[]
  actor: Character
}

export interface ApplyStatusEffectContext {
  target: Character
  statusEffect: StatusEffect
  sourceCharacterId: number
  respectImmunity?: boolean
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface ApplyStatusEffectExactContext extends ApplyStatusEffectContext {
  duration: number
  stacks?: number
}

export interface ApplyStatusEffectResult {
  applied: boolean
  refreshed: boolean
  stacked: boolean
  statusEffect: StatusEffect | null
  immune?: boolean
  immunitySourceStatus?: StatusEffect | null
  immunityReason?: string
}

export interface ApplyStatusEffectExactResult extends ApplyStatusEffectResult {
  reason?: 'invalid_status' | 'invalid_duration'
  finalDuration?: number
  finalStacks?: number
  maxStacks?: number
}

export interface ConsumeStatusEffectStackResult {
  consumed: boolean
  removed: boolean
  statusEffect: StatusEffect | null
  nextStacks: number
}

export interface StatusImmunityCheckResult {
  immune: boolean
  sourceStatusEffect?: StatusEffect
  reason?: string
}

export interface RemoveStatusEffectsByPredicateContext {
  participant: Character
  predicate: (statusEffect: StatusEffect) => boolean
  maxCount?: number
}

export type StatusControlFailureCode = 'status_forbid_all_skill_cast' | 'status_forbid_skill_tags'

export interface StatusControlFailure {
  code: StatusControlFailureCode
  reason: string
}

export interface ApplyStatusOnExpireTriggerContext {
  participant: Character
  statusEffect: StatusEffect
  reason: StatusExpireReason
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  enqueueDefeatEvent?: (context: StatusOnExpireDefeatEventContext) => void
}

export interface StatusOnExpireDefeatEventContext {
  participant: Character
  statusEffect: StatusEffect
  reason: StatusExpireReason
}

export interface ApplyStatusOnExpireTriggerResult {
  trigger: StatusOnExpireTrigger | null
  value: number
  queuedDefeat: boolean
}
