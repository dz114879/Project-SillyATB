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

export const customSkills: CustomDataBlock<Skill> = {
  mode: 'append',
  items: [
    DEMO_CUSTOM_EFFECT_SKILL,
  ],
}
