import type { BattleSettingDefinition } from '@/domain/settings/types'

export const FIELD_EFFECT_SETTING_IDS = {
  respectStatusImmunity: 'mod.fieldEffectRespectStatusImmunity',
} as const

export const fieldEffectSettings: BattleSettingDefinition[] = [
  {
    id: FIELD_EFFECT_SETTING_IDS.respectStatusImmunity,
    category: 'mod',
    label: '场地效果受状态免疫影响',
    description: '开启后，场地效果会被角色身上的状态免疫所过滤。',
    type: 'boolean',
    default: false,
    locked: false,
    visible: true,
  },
]
