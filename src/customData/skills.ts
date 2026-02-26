import type { Skill } from '@/domain/battle/types'

import type { CustomDataBlock } from './types'

const DEMO_CUSTOM_EFFECT_SKILL: Skill = {
  id: 'demo_custom_boost_action_gauge',
  name: '行动加速（Mod Demo）',
  description: '示例 custom effect：调用 demo.boostActionGauge，为友方增加行动槽。',
  tags: ['demo', 'mod', 'support', 'gauge'],
  minRange: 0,
  maxRange: 800,
  cooldownTick: 4,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'singleAlly',
  cost: {
    mp: 12,
  },
  effects: [
    {
      id: 'e_demo_boost',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: 'demo.boostActionGauge',
      payload: {
        delta: 25,
      },
    },
  ],
}

const DEMO_FIELD_STATE_SKILL_EMERALD: Skill = {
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
      executorId: 'demo.applyFieldState',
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

const DEMO_FIELD_STATE_SKILL_CRIMSON: Skill = {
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
      executorId: 'demo.applyFieldState',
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

export const customSkills: CustomDataBlock<Skill> = {
  mode: 'append',
  items: [
    DEMO_CUSTOM_EFFECT_SKILL,
    DEMO_FIELD_STATE_SKILL_EMERALD,
    DEMO_FIELD_STATE_SKILL_CRIMSON,
  ],
}
