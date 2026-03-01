import type { EnemyCastAiConfig } from '../../../domain/battle/types'

import { DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK } from './constants'

export const DEFAULT_ENEMY_CAST_AI_CONFIG: EnemyCastAiConfig = {
  mode: 'simple',
  simple: {
    basicSkillTags: ['basic'],
    cycle: [
      {
        type: 'fixedSkill',
        skillId: 'basic_slash',
      },
      {
        type: 'tagPool',
        tags: ['control', 'debuff'],
        matchMode: 'any',
      },
      {
        type: 'skillIdPool',
        skillIds: ['guard_ice', 'battle_focus'],
      },
    ],
  },
  complex: {
    basePriority: 1,
    recalcIntervalTick: DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
    rules: [
      {
        type: 'set',
        selector: {
          skillIds: ['guard_ice'],
        },
        when: {
          type: 'ratio',
          scope: 'self',
          resource: 'hp',
          op: '<=',
          value: 0.35,
        },
        value: 100,
      },
      {
        type: 'scale',
        selector: {
          skillTags: ['control'],
          matchMode: 'any',
        },
        ratio: 1.5,
      },
    ],
  },
  distance: {
    enabled: false,
    defaultMode: 'balanced',
    modeStrategy: 'fixed',
    modeRules: [],
  },
}
