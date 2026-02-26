import { defineStore } from 'pinia'
import { reactive } from 'vue'

import type {
  BattleSettingValue,
  BattleSettingsValueMap,
} from '@/domain/settings/types'
import {
  getDefaultValues,
  getSettingDefinition,
  isSettingLocked as resolveSettingLocked,
  isSettingVisible as resolveSettingVisible,
  normalizeSettingValue,
} from '@/app/battle/configs/battleSettingsCatalog'

import {
  loadSettings,
  saveSettings,
} from './settingsPersistence'

export const useSettingsStore = defineStore('settings', () => {
  const defaultSettingValues = getDefaultValues()

  const settingsValues = reactive<BattleSettingsValueMap>(
    loadSettings(defaultSettingValues),
  )

  function persistSettingsValues(): void {
    saveSettings(settingsValues)
  }

  function setSettingValue(
    settingId: string,
    nextValue: BattleSettingValue,
    options: {
      ignoreLock?: boolean
    } = {},
  ): boolean {
    const definition = getSettingDefinition(settingId)

    if (!definition) {
      console.warn(`[settingsStore] 未知设置：${settingId}`)
      return false
    }

    if (definition.locked && !options.ignoreLock) {
      return false
    }

    const normalizedValue = normalizeSettingValue(settingId, nextValue)

    if (normalizedValue === null) {
      return false
    }

    const hasChanged = settingsValues[settingId] !== normalizedValue

    if (!hasChanged) {
      return true
    }

    settingsValues[settingId] = normalizedValue
    persistSettingsValues()

    return true
  }

  function getSettingValue(settingId: string): BattleSettingValue | undefined {
    if (!(settingId in settingsValues)) {
      return undefined
    }

    const normalizedValue = normalizeSettingValue(settingId, settingsValues[settingId], false)

    if (normalizedValue === null) {
      return undefined
    }

    return normalizedValue
  }

  function resetSettingsToDefault(): void {
    Object.entries(defaultSettingValues).forEach(([settingId, value]) => {
      const normalizedValue = normalizeSettingValue(settingId, value, false)

      if (normalizedValue === null) {
        return
      }

      settingsValues[settingId] = normalizedValue
    })

    persistSettingsValues()
  }

  function isSettingLocked(settingId: string): boolean {
    return resolveSettingLocked(settingId)
  }

  function isSettingVisible(settingId: string): boolean {
    return resolveSettingVisible(settingId, settingsValues)
  }

  return {
    settingsValues,
    setSettingValue,
    getSettingValue,
    resetSettingsToDefault,
    isSettingLocked,
    isSettingVisible,
  }
})
