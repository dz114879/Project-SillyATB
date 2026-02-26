import { computed, ref } from 'vue'

import {
  battleSettingsCatalog,
  getSettingDefinition,
} from '@/app/battle/configs/battleSettingsCatalog'
import { parseHotkeyList } from '@/app/battle/hotkeys/hotkeyBinding'
import type {
  BattleSettingCategoryId,
  BattleSettingDefinition,
  HotkeyBattleSettingDefinition,
} from '@/domain/settings/types'

import {
  createHotkeySettingsController,
} from './settings/hotkeySettingsController'
import {
  useSettingUiEffects,
} from './settings/settingUiEffects'
import {
  buildSettingItems,
} from './settings/settingViewModel'
import {
  toSettingValue,
} from './settings/settingValueParser'
import type {
  BattleSettingItemViewModel,
  UseBattleSettingsOptions,
} from './settings/types'

const hotkeyDefinitions = battleSettingsCatalog.settings.filter((setting): setting is HotkeyBattleSettingDefinition => {
  return setting.type === 'hotkey'
})

export type { BattleSettingItemViewModel } from './settings/types'

export function useBattleSettings(options: UseBattleSettingsOptions) {
  const categoryTabs = computed(() => battleSettingsCatalog.categories)
  const settingDefinitionMap = new Map(
    battleSettingsCatalog.settings.map((setting) => [setting.id, setting] as const),
  )

  const activeCategoryId = ref<BattleSettingCategoryId>(
    battleSettingsCatalog.categories[0]?.id ?? 'ui',
  )

  const settingFeedbackMap = ref<Record<string, string>>({})

  const hotkeyBlacklistCodes = computed(() => {
    return parseHotkeyList(options.settingsStore.getSettingValue('hotkey.blacklist'))
  })

  const settingItems = computed<BattleSettingItemViewModel[]>(() => {
    return buildSettingItems({
      settings: battleSettingsCatalog.settings,
      activeCategoryId: activeCategoryId.value,
      settingsStore: options.settingsStore,
      settingDefinitionMap,
      t: options.t,
    })
  })

  function setFeedback(settingId: string, message: string | null): void {
    const normalizedMessage = message?.trim() ?? ''

    if (!normalizedMessage) {
      delete settingFeedbackMap.value[settingId]
      return
    }

    settingFeedbackMap.value[settingId] = normalizedMessage
  }

  function clearFeedback(settingId: string): void {
    setFeedback(settingId, null)
  }

  function setActiveCategory(categoryId: string): void {
    const isExistingCategory = categoryTabs.value.some((category) => category.id === categoryId)

    if (!isExistingCategory) {
      return
    }

    activeCategoryId.value = categoryId as BattleSettingCategoryId
  }

  function resolveSettingLabel(settingId: string): string {
    return settingDefinitionMap.get(settingId)?.label ?? settingId
  }

  const {
    handleHotkeyBindingChange,
    handleHotkeyListChange,
  } = createHotkeySettingsController({
    settingsStore: options.settingsStore,
    hotkeyDefinitions,
    hotkeyBlacklistCodes,
    resolveSettingLabel,
    setFeedback,
    t: options.t,
  })

  function handleSettingChange(
    settingId: string,
    nextValue: string | number | boolean | null,
  ): void {
    const definition = getSettingDefinition(settingId)

    if (!definition) {
      return
    }

    if (definition.type === 'hotkey') {
      handleHotkeyBindingChange(settingId, typeof nextValue === 'string' || nextValue === null ? nextValue : null)
      return
    }

    if (definition.type === 'hotkeyList') {
      handleHotkeyListChange(settingId, typeof nextValue === 'string' || nextValue === null ? nextValue : null)
      return
    }

    clearFeedback(settingId)

    const normalizedValue = toSettingValue(definition, nextValue)

    if (normalizedValue === null) {
      return
    }

    options.settingsStore.setSettingValue(settingId, normalizedValue)
  }

  useSettingUiEffects({
    settingsValues: options.settingsValues,
  })

  return {
    categoryTabs,
    activeCategoryId,
    settingItems,
    hotkeyBlacklistCodes,
    settingFeedbackMap,
    setActiveCategory,
    handleSettingChange,
  }
}
