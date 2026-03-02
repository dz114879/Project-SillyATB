import type { Skill } from '@/domain/battle/types'

import { MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID } from '../executors/applyFieldState'

const APPLY_EMERALD_DOMAIN_SKILL: Skill = {
  id: 'demo_custom_apply_field_emerald',
  name: '翡翠领域',
  description: '设置全局场地（tick 持续）。',
  iconId: 'demo_custom_apply_field_emerald',
  tags: ['mod', 'field'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 5,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'self',
  cost: {
    mp: 10,
  },
  effects: [
    {
      id: 'e_field_set_emerald',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      payload: {
        effectId: 'emerald_domain',
        durationType: 'tick',
        remaining: 60,
      },
    },
  ],
}

const APPLY_CRIMSON_DOMAIN_SKILL: Skill = {
  id: 'demo_custom_apply_field_crimson',
  name: '赤炎领域',
  description: '覆盖当前场地（tick 持续）。',
  iconId: 'demo_custom_apply_field_crimson',
  tags: ['mod', 'field'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 5,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'self',
  cost: {
    mp: 10,
  },
  effects: [
    {
      id: 'e_field_set_crimson',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      payload: {
        effectId: 'crimson_domain',
        durationType: 'tick',
        remaining: 60,
      },
    },
  ],
}

export const fieldEffectModSkills: Skill[] = [
  APPLY_EMERALD_DOMAIN_SKILL,
  APPLY_CRIMSON_DOMAIN_SKILL,
]
