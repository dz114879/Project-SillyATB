import type { BattleSettingDefinition } from '@/domain/settings/types'

export const DIALOGUE_BUBBLE_SETTING_IDS = {
  enabled: 'mod.dialogueBubble.enabled',
  visibleDurationMs: 'mod.dialogueBubble.visibleDurationMs',
  randomMinIntervalMs: 'mod.dialogueBubble.randomMinIntervalMs',
  randomMaxIntervalMs: 'mod.dialogueBubble.randomMaxIntervalMs',
  randomCooldownAfterNonRandomMs: 'mod.dialogueBubble.randomCooldownAfterNonRandomMs',
} as const

export const DIALOGUE_BUBBLE_DEFAULTS = {
  enabled: true,
  visibleDurationMs: 1800,
  randomMinIntervalMs: 3200,
  randomMaxIntervalMs: 6800,
  randomCooldownAfterNonRandomMs: 2400,
} as const

export const dialogueBubbleSettings: BattleSettingDefinition[] = [
  {
    id: DIALOGUE_BUBBLE_SETTING_IDS.enabled,
    category: 'mod',
    label: '启用动态台词气泡',
    description: '开启后，角色会在战斗中显示动态台词气泡。',
    type: 'boolean',
    default: DIALOGUE_BUBBLE_DEFAULTS.enabled,
    locked: false,
    visible: true,
  },
  {
    id: DIALOGUE_BUBBLE_SETTING_IDS.visibleDurationMs,
    category: 'mod',
    label: '气泡显示时长（ms）',
    description: '台词气泡每次显示的持续时间。',
    type: 'number',
    default: DIALOGUE_BUBBLE_DEFAULTS.visibleDurationMs,
    locked: false,
    visible: true,
    min: 400,
    max: 6000,
    step: 100,
    dependsOn: {
      settingId: DIALOGUE_BUBBLE_SETTING_IDS.enabled,
      equals: true,
    },
  },
  {
    id: DIALOGUE_BUBBLE_SETTING_IDS.randomMinIntervalMs,
    category: 'mod',
    label: '随机触发最小间隔（ms）',
    description: '随机台词调度的最小等待时长。',
    type: 'number',
    default: DIALOGUE_BUBBLE_DEFAULTS.randomMinIntervalMs,
    locked: false,
    visible: true,
    min: 800,
    max: 30000,
    step: 100,
    dependsOn: {
      settingId: DIALOGUE_BUBBLE_SETTING_IDS.enabled,
      equals: true,
    },
  },
  {
    id: DIALOGUE_BUBBLE_SETTING_IDS.randomMaxIntervalMs,
    category: 'mod',
    label: '随机触发最大间隔（ms）',
    description: '随机台词调度的最大等待时长。',
    type: 'number',
    default: DIALOGUE_BUBBLE_DEFAULTS.randomMaxIntervalMs,
    locked: false,
    visible: true,
    min: 800,
    max: 45000,
    step: 100,
    dependsOn: {
      settingId: DIALOGUE_BUBBLE_SETTING_IDS.enabled,
      equals: true,
    },
  },
  {
    id: DIALOGUE_BUBBLE_SETTING_IDS.randomCooldownAfterNonRandomMs,
    category: 'mod',
    label: '非随机触发后随机冷却（ms）',
    description: '施法/受击/开场台词触发后，随机台词会进入冷却。',
    type: 'number',
    default: DIALOGUE_BUBBLE_DEFAULTS.randomCooldownAfterNonRandomMs,
    locked: false,
    visible: true,
    min: 0,
    max: 20000,
    step: 100,
    dependsOn: {
      settingId: DIALOGUE_BUBBLE_SETTING_IDS.enabled,
      equals: true,
    },
  },
]
