import type { Skill } from '@/domain/battle/types'

import { DEMO_APPLY_FIELD_STATE_EXECUTOR_ID } from '../executors/applyFieldState'

export const DEMO_FIELD_STATE_SKILL_EMERALD: Skill = {
  id: 'demo_custom_apply_field_emerald',
  name: '翡翠领域（Mod Demo）',
  description: '示例 custom effect：设置全局场地（tick 持续）。',
  iconId: 'demo_custom_apply_field_emerald',
  tags: ['demo', 'mod', 'field'],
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
      id: 'e_demo_set_field_emerald',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      payload: {
        fieldId: 'emerald_domain',
        fieldName: '翡翠领域',
        iconId: 'emerald_domain',
        durationType: 'tick',
        remaining: 4,
      },
    },
  ],
}

export const DEMO_FIELD_STATE_SKILL_CRIMSON: Skill = {
  id: 'demo_custom_apply_field_crimson',
  name: '赤炎领域（Mod Demo）',
  description: '示例 custom effect：覆盖当前场地，验证替换语义。',
  iconId: 'demo_custom_apply_field_crimson',
  tags: ['demo', 'mod', 'field'],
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
      id: 'e_demo_set_field_crimson',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      payload: {
        fieldId: 'crimson_domain',
        fieldName: '赤炎领域',
        iconId: 'crimson_domain',
        durationType: 'tick',
        remaining: 3,
      },
    },
  ],
}

export const demoCustomEffectSkills: Skill[] = [
  DEMO_FIELD_STATE_SKILL_EMERALD,
  DEMO_FIELD_STATE_SKILL_CRIMSON,
]
