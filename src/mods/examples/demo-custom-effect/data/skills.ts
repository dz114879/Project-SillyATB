import type { Skill } from '@/domain/battle/types'

import { DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID } from '../executors/boostActionGauge'

const DEMO_BOOST_ACTION_GAUGE_SKILL: Skill = {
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
      executorId: DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
      payload: {
        delta: 25,
      },
    },
  ],
}

export const demoCustomEffectSkills: Skill[] = [
  DEMO_BOOST_ACTION_GAUGE_SKILL,
]
