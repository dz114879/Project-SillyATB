import type { Ref } from 'vue'

import type { UiSelectOption } from '@/components/ui/UiSelect.vue'
import type {
  BattleSettingDefinition,
  BattleSettingValue,
  BattleSettingsValueMap,
} from '@/domain/settings/types'

import type { UseI18nResult } from '../../useI18n'

export type BattleSettingControlType = 'select' | 'slider' | 'hotkey' | 'hotkeyList'

export type BattleSettingsTranslator = UseI18nResult['t']

export interface BattleSettingsStoreActions {
  setSettingValue: (settingId: string, nextValue: BattleSettingValue) => boolean
  isSettingVisible: (settingId: string) => boolean
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
}

export interface BattleSettingItemViewModel {
  id: string
  label: string
  type: BattleSettingDefinition['type']
  value: BattleSettingValue
  locked: boolean
  options: UiSelectOption[]
  indentLevel: number
  controlType: BattleSettingControlType
  min?: number
  max?: number
  step?: number
}

export interface UseBattleSettingsOptions {
  settingsStore: BattleSettingsStoreActions
  settingsValues: Ref<BattleSettingsValueMap>
  t: BattleSettingsTranslator
}
