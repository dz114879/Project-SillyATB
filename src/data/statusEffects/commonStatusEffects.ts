import type { StatusEffect, StatusEffectId } from '../../domain/battle/types'

function cloneStatusEffect(statusEffect: StatusEffect): StatusEffect {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(statusEffect)
  }

  return JSON.parse(JSON.stringify(statusEffect)) as StatusEffect
}

const GUARD_ICE_BUFF: StatusEffect = {
  id: 'guard_ice_buff',
  name: '加防',
  flavorDescription: '薄冰在护甲表面凝成一层冷雾，冲击被悄悄卸开。',
  detailDescription: '防御提升并获得 15% 受到伤害减免。更适合在对手即将爆发前提前覆盖。',
  durationType: 'tick',
  duration: 6,
  sourceCharacterId: 0,
  tags: ['buff', 'ice', 'guard'],
  statModifiers: [
    {
      stat: 'DEF',
      op: 'add',
      value: 45,
    },
  ],
  eventModifiers: [],
  directEffectModifiers: [
    {
      affect: 'damage',
      appliesTo: 'incoming',
      multiplier: 0.85,
    },
  ],
  visible: true,
}

const BATTLE_FOCUS_BUFF: StatusEffect = {
  id: 'battle_focus_buff',
  name: '加攻',
  flavorDescription: '呼吸与心跳进入同一节拍，下一击会更沉、更准。',
  detailDescription: '基础攻击提升并在伤害结算前再追加一段攻击加成；物理标签伤害额外提升 15%。',
  durationType: 'action',
  duration: 2,
  sourceCharacterId: 0,
  tags: ['buff', 'focus'],
  statModifiers: [
    {
      stat: 'ATK',
      op: 'add',
      value: 40,
    },
  ],
  eventModifiers: [
    {
      stat: 'ATK',
      op: 'add',
      value: 20,
      timing: 'before',
      eventTypes: ['DamageApply'],
    },
  ],
  directEffectModifiers: [
    {
      affect: 'damage',
      appliesTo: 'outgoing',
      multiplier: 1.15,
      tags: ['physical'],
      matchMode: 'any',
    },
  ],
  visible: true,
}

const REGEN_TIDE_HOT: StatusEffect = {
  id: 'regen_tide_hot',
  name: '回血（线性衰减）',
  flavorDescription: '温和的潮汐能量持续回流，伤口会在数个节拍内缓慢闭合。',
  detailDescription: '每 2 Tick 触发一次治疗，治疗量会随持续时间线性衰减，可叠加至 3 层并共享持续时间。',
  durationType: 'tick',
  duration: 8,
  sourceCharacterId: 0,
  tags: ['buff', 'regen', 'hot'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  stacking: {
    maxStacks: 3,
    durationModel: 'shared',
  },
  periodic: {
    intervalTick: 2,
    effect: 'heal',
    baseValue: 28,
    curve: {
      type: 'linear',
      from: 1,
      to: 0.65,
    },
  },
}

const ARCANE_SILENCE_LOCK: StatusEffect = {
  id: 'arcane_silence_lock',
  name: '禁用敌方所有行动',
  flavorDescription: '紊乱的法印封住了声带与咏唱，所有指令都像沉入深水。',
  detailDescription: '控制效果：目标在持续期间无法施放任何技能。',
  durationType: 'tick',
  duration: 20,
  sourceCharacterId: 0,
  tags: ['debuff', 'silence', 'mind', 'control'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  control: {
    forbidAllSkillCast: true,
  },
}

const MELEE_SEAL_LOCK: StatusEffect = {
  id: 'melee_seal_lock',
  name: '近战技能无法使用',
  durationType: 'tick',
  duration: 5,
  sourceCharacterId: 0,
  tags: ['debuff', 'seal', 'control'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  control: {
    forbidSkillTags: {
      tags: ['melee', 'physical'],
      matchMode: 'any',
    },
  },
}

const TRIPWIRE_MOVE_FAIL: StatusEffect = {
  id: 'tripwire_move_fail',
  name: '移动将失败',
  durationType: 'tick',
  duration: 8,
  sourceCharacterId: 0,
  tags: ['debuff', 'snare', 'control'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  stacking: {
    maxStacks: 2,
    durationModel: 'shared',
  },
  control: {
    failNextMove: true,
  },
}

const THORN_REFLECT_BARRIER: StatusEffect = {
  id: 'thorn_reflect_barrier',
  name: '双倍反伤',
  flavorDescription: '荆棘护幕向外翻卷，每一次命中都会被原路刺回。',
  detailDescription: '受到命中时触发反伤：按 200% 比例反弹并附加固定伤害，且默认禁止反伤连锁。',
  durationType: 'enemyAction',
  duration: 2,
  sourceCharacterId: 0,
  tags: ['buff', 'reflect', 'counter'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  triggers: {
    onHit: {
      type: 'reflectDamage',
      ratio: 2,
      flat: 10,
      allowReflectChain: false,
    },
  },
}

const DOUBLE_CAST_NEXT_SKILL: StatusEffect = {
  id: 'double_cast_next_skill',
  name: '下个技能双发',
  durationType: 'action',
  duration: 1,
  sourceCharacterId: 0,
  tags: ['buff', 'cast', 'repeat'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  triggers: {
    onCast: {
      type: 'repeatSkill',
      extraCasts: 1,
    },
  },
}

const STATUS_IMMUNITY_AEGIS: StatusEffect = {
  id: 'status_immunity_aegis',
  name: '免疫任何状态',
  durationType: 'tick',
  duration: 4,
  sourceCharacterId: 0,
  tags: ['buff', 'immunity', 'holy'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
  immunity: {
    all: true,
  },
}

const VOLATILE_MARK_BOMB: StatusEffect = {
  id: 'volatile_mark_bomb',
  name: '延迟伤害',
  durationType: 'tick',
  duration: 3,
  sourceCharacterId: 0,
  tags: ['debuff', 'bomb'],
  statModifiers: [],
  eventModifiers: [],
  visible: false,
  triggers: {
    onExpire: {
      type: 'damage',
      value: 950,
      onlyReasons: ['tick', 'removed'],
    },
  },
}

const COMMON_STATUS_EFFECT_LIBRARY: Record<StatusEffectId, StatusEffect> = {
  [GUARD_ICE_BUFF.id]: GUARD_ICE_BUFF,
  [BATTLE_FOCUS_BUFF.id]: BATTLE_FOCUS_BUFF,
  [REGEN_TIDE_HOT.id]: REGEN_TIDE_HOT,
  [ARCANE_SILENCE_LOCK.id]: ARCANE_SILENCE_LOCK,
  [MELEE_SEAL_LOCK.id]: MELEE_SEAL_LOCK,
  [TRIPWIRE_MOVE_FAIL.id]: TRIPWIRE_MOVE_FAIL,
  [THORN_REFLECT_BARRIER.id]: THORN_REFLECT_BARRIER,
  [DOUBLE_CAST_NEXT_SKILL.id]: DOUBLE_CAST_NEXT_SKILL,
  [STATUS_IMMUNITY_AEGIS.id]: STATUS_IMMUNITY_AEGIS,
  [VOLATILE_MARK_BOMB.id]: VOLATILE_MARK_BOMB,
}

export const COMMON_STATUS_EFFECT_IDS = Object.freeze(
  Object.keys(COMMON_STATUS_EFFECT_LIBRARY) as StatusEffectId[],
)

export function getCommonStatusEffectById(statusEffectId: StatusEffectId): StatusEffect | null {
  const statusEffect = COMMON_STATUS_EFFECT_LIBRARY[statusEffectId]

  if (!statusEffect) {
    return null
  }

  return cloneStatusEffect(statusEffect)
}
