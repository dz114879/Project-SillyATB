import type {
  BattleEventType,
  DurationType,
  HookTiming,
  ModifierOperation,
} from '../enums'

import type {
  CharacterId,
  NumericStatKey,
  StatusDurationModel,
  StatusEffectId,
  StatusExpireReason,
  TagMatchMode,
} from './base'

export interface StatModifierDescriptor {
  stat: NumericStatKey
  op: ModifierOperation
  value: number
}

export interface EventModifierDescriptor {
  stat: NumericStatKey
  op: ModifierOperation
  value: number
  timing?: HookTiming
  eventTypes?: BattleEventType[]
  tags?: string[]
}

export interface StatusTagMatchRule {
  tags: string[]
  matchMode: TagMatchMode
}

export interface StatusStackingConfig {
  maxStacks: number
  durationModel?: StatusDurationModel
}

export interface StatusPeriodicCurveConfig {
  type: 'linear' | 'exponential'
  from: number
  to: number
  exponent?: number
}

export interface StatusPeriodicConfig {
  intervalTick: number
  effect: 'damage' | 'heal'
  baseValue: number
  curve?: StatusPeriodicCurveConfig
}

export interface StatusControlConfig {
  forbidAllSkillCast?: boolean
  forbidSkillTags?: StatusTagMatchRule
  failNextMove?: boolean
}

export interface StatusImmunityConfig {
  all?: boolean
  byTags?: StatusTagMatchRule
  byIds?: StatusEffectId[]
}

export interface StatusDirectEffectModifierDescriptor {
  affect: 'damage' | 'heal'
  appliesTo: 'outgoing' | 'incoming'
  multiplier: number
  tags?: string[]
  matchMode?: TagMatchMode
}

export interface StatusOnHitTrigger {
  type: 'reflectDamage'
  ratio: number
  flat?: number
  allowReflectChain?: boolean
}

export interface StatusOnExpireTrigger {
  type: 'damage' | 'heal'
  value: number
  onlyReasons?: StatusExpireReason[]
}

export interface StatusOnCastRepeatSkillTrigger {
  type: 'repeatSkill'
  extraCasts: number
  onlySkillTags?: StatusTagMatchRule
}

export type StatusOnCastTrigger = StatusOnCastRepeatSkillTrigger

export interface StatusTriggerConfig {
  onHit?: StatusOnHitTrigger
  onExpire?: StatusOnExpireTrigger
  onCast?: StatusOnCastTrigger
}

export interface StatusEffect {
  id: StatusEffectId
  name: string
  flavorDescription?: string
  detailDescription?: string
  durationType: DurationType
  duration: number
  sourceCharacterId: CharacterId
  tags: string[]
  statModifiers: StatModifierDescriptor[]
  eventModifiers: EventModifierDescriptor[]
  visible: boolean
  stacking?: StatusStackingConfig
  directEffectModifiers?: StatusDirectEffectModifierDescriptor[]
  stacks?: number
  /**
   * 预留 perStack 模式的独立层时长扩展位，本期仅 shared 生效。
   */
  stackDurations?: number[]
  periodic?: StatusPeriodicConfig
  /**
   * 运行时周期计数器，用于保证叠层刷新时不重置计数。
   */
  periodicTickCounter?: number
  /**
   * 运行时初始时长快照，用于周期曲线计算。
   */
  initialDuration?: number
  control?: StatusControlConfig
  immunity?: StatusImmunityConfig
  triggers?: StatusTriggerConfig
}
