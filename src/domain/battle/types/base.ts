export type CharacterId = number
export type SkillId = string
export type StatusEffectId = string
export type FieldEffectId = string
export type FieldStateId = FieldEffectId
export type BattleEventId = string
export type FieldDurationType = 'tick' | 'infinite'

export type BattleLocaleCode = 'zh-CN' | 'en-US'
export type BattleThemeCode = 'default' | 'dark'
export type CommandPanelVisibilityMode = 'always' | 'ready'
export type AutoSlowMotionMode = 'off' | 'untilCast' | 'untilCastOrTimeout'

export const SOUND_EFFECT_KEYS = ['castStart', 'hit', 'fullCharge'] as const
export type SoundEffectKey = (typeof SOUND_EFFECT_KEYS)[number]

export type CharacterBaseStatKey =
  | 'maxHP'
  | 'maxMP'
  | 'SPD'
  | 'ATK'
  | 'DEF'
  | 'AGI'
  | 'HIT'
  | 'reach'
  | 'moveSpeed'
  | 'defenseEfficiency'

export type NumericStatKey = CharacterBaseStatKey | 'HP' | 'MP'

export type TagMatchMode = 'any' | 'all'
export type StatusDurationModel = 'shared' | 'perStack'
export type StatusExpireReason = 'tick' | 'action' | 'enemyAction' | 'removed'
