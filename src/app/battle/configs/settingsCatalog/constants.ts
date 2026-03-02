import type {
  BattleSettingCategoryDefinition,
  BattleSettingCategoryId,
} from '@/domain/settings/types'

export const FALLBACK_CATEGORIES: BattleSettingCategoryDefinition[] = [
  { id: 'ui', label: '界面' },
  { id: 'info', label: '信息' },
  { id: 'gameplay', label: '游戏性' },
  { id: 'hotkey', label: '快捷键' },
  { id: 'debug', label: '调试' },
  { id: 'mod', label: '模组' },
]

export const VALID_CATEGORY_IDS = new Set<BattleSettingCategoryId>([
  'ui',
  'info',
  'gameplay',
  'hotkey',
  'debug',
  'mod',
])
