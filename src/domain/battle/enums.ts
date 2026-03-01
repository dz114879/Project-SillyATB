export const BATTLE_PHASES = ['idle', 'running', 'ended'] as const
export type BattlePhase = (typeof BATTLE_PHASES)[number]

export const COMBAT_ROLES = ['ally', 'enemy'] as const
export type CombatRole = (typeof COMBAT_ROLES)[number]

export const CHARGE_STATES = ['charging', 'ready', 'casting', 'executing'] as const
export type ChargeState = (typeof CHARGE_STATES)[number]

export const ANIM_STATES = ['stand', 'run', 'attack', 'cast', 'hit', 'recover', 'die', 'win'] as const
export type AnimState = (typeof ANIM_STATES)[number]

export const DURATION_TYPES = ['tick', 'action', 'enemyAction'] as const
export type DurationType = (typeof DURATION_TYPES)[number]

export const COMMAND_SOURCES = ['player', 'ai'] as const
export type CommandSource = (typeof COMMAND_SOURCES)[number]

export const SKILL_TARGET_TYPES = ['none', 'self', 'singleEnemy', 'singleAlly', 'allEnemies', 'allAllies'] as const
export type SkillTargetType = (typeof SKILL_TARGET_TYPES)[number]

export const SKILL_EFFECT_TYPES = [
  'damage',
  'heal',
  'applyStatus',
  'removeStatus',
  'dispelStatus',
  'interrupt',
  'move',
  'moveSelf',
  'moveEnemy',
  'adjustActionGauge',
  'adjustMoveGauge',
  'learnSkill',
  'forgetSkill',
  'custom',
] as const
export type SkillEffectType = (typeof SKILL_EFFECT_TYPES)[number]

export const EFFECT_DELIVERY_TYPES = ['instant', 'projectile'] as const
export type EffectDeliveryType = (typeof EFFECT_DELIVERY_TYPES)[number]

export const MOVE_ACTION_TYPES = ['walk', 'dash', 'teleport', 'knockback'] as const
export type MoveActionType = (typeof MOVE_ACTION_TYPES)[number]

export const HOOK_TIMINGS = ['before', 'after'] as const
export type HookTiming = (typeof HOOK_TIMINGS)[number]

export const MODIFIER_OPERATIONS = ['add', 'mul', 'set'] as const
export type ModifierOperation = (typeof MODIFIER_OPERATIONS)[number]

export const BATTLE_EVENT_TYPES = [
  'SkillCastStart',
  'SkillEffectApply',
  'SkillEffectStep',
  'DamageApply',
  'HealApply',
  'MoveStart',
  'MoveStep',
  'MoveEnd',
  'Interrupt',
  'Defeat',
  'ProjectileSpawn',
  'ProjectileHit',
  'ActionGaugeFull',
  'BattleStart',
  'BattleEnd',
] as const
export type BattleEventType = (typeof BATTLE_EVENT_TYPES)[number]
