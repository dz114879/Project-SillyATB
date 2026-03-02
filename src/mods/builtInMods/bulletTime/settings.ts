import type { BattleSettingDefinition } from '@/domain/settings/types'

export const BULLET_TIME_SETTING_IDS = {
  enabled: 'mod.bulletTime.enabled',
  allowManualToggle: 'mod.bulletTime.allowManualToggle',
  autoWhenReady: 'mod.bulletTime.autoWhenReady',
  autoMode: 'mod.bulletTime.autoMode',
  autoMaxDurationTick: 'mod.bulletTime.autoMaxDurationTick',
} as const

export const BULLET_TIME_DEFAULTS = {
  enabled: true,
  allowManualToggle: true,
  autoWhenReady: false,
  autoMode: 'untilCast',
  autoMaxDurationTick: 20,
} as const

export const bulletTimeSettings: BattleSettingDefinition[] = [
  {
    id: BULLET_TIME_SETTING_IDS.enabled,
    category: 'mod',
    label: '启用子弹时间',
    description: '关闭后，手动与自动子弹时间功能均失效。',
    type: 'boolean',
    default: BULLET_TIME_DEFAULTS.enabled,
    locked: false,
    visible: true,
  },
  {
    id: BULLET_TIME_SETTING_IDS.allowManualToggle,
    category: 'mod',
    label: '允许手动切换子弹时间',
    type: 'boolean',
    default: BULLET_TIME_DEFAULTS.allowManualToggle,
    locked: false,
    visible: true,
    dependsOn: {
      settingId: BULLET_TIME_SETTING_IDS.enabled,
      equals: true,
    },
  },
  {
    id: BULLET_TIME_SETTING_IDS.autoWhenReady,
    category: 'mod',
    label: '行动槽就绪时自动子弹时间',
    type: 'boolean',
    default: BULLET_TIME_DEFAULTS.autoWhenReady,
    locked: false,
    visible: true,
    dependsOn: {
      settingId: BULLET_TIME_SETTING_IDS.enabled,
      equals: true,
    },
  },
  {
    id: BULLET_TIME_SETTING_IDS.autoMode,
    category: 'mod',
    label: '自动子弹时间模式',
    type: 'select',
    default: BULLET_TIME_DEFAULTS.autoMode,
    locked: false,
    visible: true,
    dependsOn: {
      settingId: BULLET_TIME_SETTING_IDS.autoWhenReady,
      equals: true,
    },
    options: [
      {
        value: 'untilCast',
        label: '直到施放技能',
      },
      {
        value: 'untilCastOrTimeout',
        label: '直到施放技能或超时',
      },
    ],
  },
  {
    id: BULLET_TIME_SETTING_IDS.autoMaxDurationTick,
    category: 'mod',
    label: '自动子弹时间最大持续（Tick）',
    type: 'number',
    default: BULLET_TIME_DEFAULTS.autoMaxDurationTick,
    locked: false,
    visible: true,
    dependsOn: {
      settingId: BULLET_TIME_SETTING_IDS.autoMode,
      equals: 'untilCastOrTimeout',
    },
    min: 5,
    max: 60,
    step: 5,
    options: [
      {
        value: 10,
        label: '10 Tick',
      },
      {
        value: 20,
        label: '20 Tick',
      },
      {
        value: 30,
        label: '30 Tick',
      },
      {
        value: 40,
        label: '40 Tick',
      },
    ],
  },
]
