import type { Skill, SkillId } from '../../domain/battle/types'
import { validateSkillLibrary } from './skillValidation'

function cloneSkill(skill: Skill): Skill {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(skill)
  }

  return JSON.parse(JSON.stringify(skill)) as Skill
}

const BASIC_SLASH: Skill = {
  id: 'basic_slash',
  name: '普通斩击',
  description: '近战普通攻击，无吟唱。',
  tags: ['basic', 'physical', 'melee', 'attack'],
  minRange: 0,
  maxRange: 160,
  cooldownTick: 0,
  castTimeTick: 0,
  recoveryTick: 3,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: {
    mp: 0,
  },
  effects: [
    {
      id: 'basic_slash_damage',
      type: 'damage',
      eventType: 'DamageApply',
      delivery: 'instant',
      basePower: 120,
      power: 120,
      scalingFormula: '1 + caster.ATK / 180',
      hitRateBonus: 0,
      tags: ['physical', 'melee'],
    },
  ],
}

const FIRE_BOLT: Skill = {
  id: 'fire_bolt',
  name: '火焰箭',
  description: '短吟唱的远程法术，可被打断。',
  tags: ['magic', 'cast', 'interruptible', 'ranged'],
  minRange: 80,
  maxRange: 680,
  cooldownTick: 7,
  castTimeTick: 4,
  recoveryTick: 2,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: {
    mp: 40,
  },
  effects: [
    {
      id: 'fire_bolt_damage',
      type: 'damage',
      eventType: 'DamageApply',
      delivery: 'instant',
      basePower: 170,
      power: 170,
      scalingFormula: '1 + caster.DEF / 220',
      hitRateBonus: 5,
      tags: ['magic', 'ranged'],
    },
  ],
}

const GUARD_ICE: Skill = {
  id: 'guard_ice',
  name: '寒冰护体',
  description: '为自己施加防御增益（tick 持续）。',
  tags: ['magic', 'buff', 'ice'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 8,
  castTimeTick: 0,
  recoveryTick: 2,
  canMoveWhileCast: false,
  targetType: 'self',
  cost: {
    mp: 25,
  },
  effects: [
    {
      id: 'guard_ice_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'guard_ice_buff',
    },
  ],
}

const BATTLE_FOCUS: Skill = {
  id: 'battle_focus',
  name: '战意集中',
  description: '为自己施加攻击增益（按行动次数衰减）。',
  tags: ['buff', 'focus', 'physical'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 6,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'self',
  cost: {
    mp: 15,
  },
  effects: [
    {
      id: 'battle_focus_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'battle_focus_buff',
    },
  ],
}

const REGEN_TIDE: Skill = {
  id: 'regen_tide',
  name: '再生潮汐',
  description: '施加可叠层的周期治疗状态。',
  tags: ['magic', 'buff', 'regen'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 6,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'self',
  cost: {
    mp: 30,
  },
  effects: [
    {
      id: 'regen_tide_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'regen_tide_hot',
    },
  ],
}

const ARCANE_SILENCE: Skill = {
  id: 'arcane_silence',
  name: '奥术沉默',
  description: '使目标短时间无法施放任何技能。',
  tags: ['magic', 'debuff', 'mind', 'control'],
  minRange: 80,
  maxRange: 650,
  cooldownTick: 10,
  castTimeTick: 10,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: {
    mp: 45,
  },
  effects: [
    {
      id: 'arcane_silence_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'arcane_silence_lock',
    },
  ],
}

const TRIPWIRE_SNARE: Skill = {
  id: 'tripwire_snare',
  name: '绊索陷阱',
  description: '施加“下次移动失败”状态，可叠层。',
  tags: ['trap', 'debuff', 'control'],
  minRange: 0,
  maxRange: 220,
  cooldownTick: 5,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'singleEnemy',
  cost: {
    mp: 20,
  },
  effects: [
    {
      id: 'tripwire_snare_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'tripwire_move_fail',
    },
  ],
}

const THORN_BARRIER: Skill = {
  id: 'thorn_barrier',
  name: '双倍奉还',
  description: '施加按敌方行动衰减的反伤状态。',
  tags: ['buff', 'counter', 'magic'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 9,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'self',
  cost: {
    mp: 28,
  },
  effects: [
    {
      id: 'thorn_barrier_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'thorn_reflect_barrier',
    },
  ],
}

const STATUS_IMMUNITY_AEGIS: Skill = {
  id: 'status_immunity_aegis',
  name: '免疫状态',
  description: '短时间免疫所有状态。',
  tags: ['buff', 'immunity', 'holy'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 12,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'self',
  cost: {
    mp: 35,
  },
  effects: [
    {
      id: 'status_immunity_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'status_immunity_aegis',
    },
  ],
}

const VOLATILE_MARK: Skill = {
  id: 'volatile_mark',
  name: '延迟造成伤害',
  description: '施加隐藏印记，到期造成伤害。',
  tags: ['debuff', 'bomb', 'magic'],
  minRange: 60,
  maxRange: 650,
  cooldownTick: 7,
  castTimeTick: 1,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: {
    mp: 22,
  },
  effects: [
    {
      id: 'volatile_mark_apply_status',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      statusEffectId: 'volatile_mark_bomb',
    },
  ],
}

const PURGE_WAVE: Skill = {
  id: 'purge_wave',
  name: '驱散敌方buff',
  description: '驱散目标最多 2 个增益状态。',
  tags: ['magic', 'utility', 'dispel'],
  minRange: 80,
  maxRange: 700,
  cooldownTick: 6,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'singleEnemy',
  cost: {
    mp: 18,
  },
  effects: [
    {
      id: 'purge_wave_dispel_status',
      type: 'dispelStatus',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      dispel: {
        mode: 'byTags',
        tags: ['buff'],
        matchMode: 'any',
        maxCount: 2,
      },
    },
  ],
}

const TACTICAL_ESCAPE: Skill = {
  id: 'tactical_escape',
  name: '战术脱离',
  description: '在安全距离完成长吟唱后立即脱离战斗。',
  tags: ['utility', 'escape', 'cast', 'special'],
  minRange: 800,
  maxRange: 5000,
  cooldownTick: 12,
  castTimeTick: 30,
  recoveryTick: 0,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: {
    mp: 30,
  },
  effects: [
    {
      id: 'tactical_escape_adjust_action_gauge',
      type: 'adjustActionGauge',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      delta: 0,
    },
  ],
  battleOutcomeOnCastComplete: 'escape',
}

const COMMON_SKILL_LIBRARY: Record<SkillId, Skill> = {
  [BASIC_SLASH.id]: BASIC_SLASH,
  [FIRE_BOLT.id]: FIRE_BOLT,
  [GUARD_ICE.id]: GUARD_ICE,
  [BATTLE_FOCUS.id]: BATTLE_FOCUS,
  [REGEN_TIDE.id]: REGEN_TIDE,
  [ARCANE_SILENCE.id]: ARCANE_SILENCE,
  [TRIPWIRE_SNARE.id]: TRIPWIRE_SNARE,
  [THORN_BARRIER.id]: THORN_BARRIER,
  [STATUS_IMMUNITY_AEGIS.id]: STATUS_IMMUNITY_AEGIS,
  [VOLATILE_MARK.id]: VOLATILE_MARK,
  [PURGE_WAVE.id]: PURGE_WAVE,
  [TACTICAL_ESCAPE.id]: TACTICAL_ESCAPE,
}

validateSkillLibrary(Object.values(COMMON_SKILL_LIBRARY))

export const COMMON_SKILL_IDS = Object.freeze(Object.keys(COMMON_SKILL_LIBRARY) as SkillId[])

export function getCommonSkillById(skillId: SkillId): Skill | null {
  const skill = COMMON_SKILL_LIBRARY[skillId]

  if (!skill) {
    return null
  }

  return cloneSkill(skill)
}

export function createSkillLoadout(skillIds: SkillId[]): Skill[] {
  const loadout: Skill[] = []
  const seen = new Set<SkillId>()

  for (const skillId of skillIds) {
    if (seen.has(skillId)) {
      throw new Error(`角色技能配置存在重复 skillId: ${skillId}`)
    }

    const skill = getCommonSkillById(skillId)

    if (!skill) {
      throw new Error(`未找到技能定义: ${skillId}`)
    }

    loadout.push(skill)
    seen.add(skillId)
  }

  return loadout
}
