import type { BattleSettingDefinition } from '@/domain/settings/types'

export const DODGE_AND_CRIT_SETTING_IDS = {
  allowCritical: 'mod.dodgeAndCrit.allowCritical',
  allowEvade: 'mod.dodgeAndCrit.allowEvade',
  evadeBlocksFollowingEffects: 'mod.dodgeAndCrit.evadeBlocksFollowingEffects',
  criticalDamageMultiplier: 'mod.dodgeAndCrit.criticalDamageMultiplier',
} as const

export const dodgeAndCritSettings: BattleSettingDefinition[] = [
  {
    id: DODGE_AND_CRIT_SETTING_IDS.allowCritical,
    category: 'mod',
    label: '允许暴击',
    description: '根据 HIT/AGI 差值触发暴击判定。',
    type: 'boolean',
    default: true,
    locked: false,
    visible: true,
  },
  {
    id: DODGE_AND_CRIT_SETTING_IDS.allowEvade,
    category: 'mod',
    label: '允许闪避',
    description: '根据 HIT/AGI 差值触发闪避判定。',
    type: 'boolean',
    default: true,
    locked: false,
    visible: true,
  },
  {
    id: DODGE_AND_CRIT_SETTING_IDS.evadeBlocksFollowingEffects,
    category: 'mod',
    label: '闪避阻断后续效果',
    description: '闪避时将当前伤害效果标记为失败，从而阻断后续效果。',
    type: 'boolean',
    default: false,
    locked: false,
    visible: true,
    dependsOn: {
      settingId: DODGE_AND_CRIT_SETTING_IDS.allowEvade,
      equals: true,
    },
  },
  {
    id: DODGE_AND_CRIT_SETTING_IDS.criticalDamageMultiplier,
    category: 'mod',
    label: '暴击伤害倍率',
    description: '暴击时对伤害倍率（m2）进行额外放大。',
    type: 'number',
    default: 2,
    locked: false,
    visible: true,
    min: 1,
    max: 5,
    step: 0.5,
  },
]
