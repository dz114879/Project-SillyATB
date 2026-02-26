import type { Ref } from 'vue'

import {
  applyBindingWithConflictResolution,
  normalizeKeyCode,
  parseHotkeyList,
  stringifyHotkeyList,
} from '@/app/battle/hotkeys/hotkeyBinding'
import type { HotkeyBattleSettingDefinition } from '@/domain/settings/types'

import type {
  BattleSettingsStoreActions,
  BattleSettingsTranslator,
} from './types'

interface HotkeySettingsControllerOptions {
  settingsStore: BattleSettingsStoreActions
  hotkeyDefinitions: HotkeyBattleSettingDefinition[]
  hotkeyBlacklistCodes: Ref<string[]>
  resolveSettingLabel: (settingId: string) => string
  setFeedback: (settingId: string, message: string | null) => void
  t: BattleSettingsTranslator
}

export function buildAllHotkeyValues(
  settingsStore: BattleSettingsStoreActions,
  hotkeyDefinitions: HotkeyBattleSettingDefinition[],
): Record<string, string | undefined> {
  return Object.fromEntries(
    hotkeyDefinitions.map((definition) => {
      const rawValue = settingsStore.getSettingValue(definition.id)
      return [definition.id, typeof rawValue === 'string' ? rawValue : undefined]
    }),
  )
}

export function createHotkeySettingsController(options: HotkeySettingsControllerOptions) {
  function handleHotkeyBindingChange(settingId: string, nextValue: string | null): void {
    const nextCode = nextValue ?? ''
    const normalizedNextCode = normalizeKeyCode(nextCode)

    if (normalizedNextCode === null) {
      options.setFeedback(settingId, options.t('settings.hotkey.invalidCode', { key: nextCode }))
      return
    }

    if (normalizedNextCode && options.hotkeyBlacklistCodes.value.includes(normalizedNextCode)) {
      options.setFeedback(settingId, options.t('settings.hotkey.blockedByBlacklist', { key: normalizedNextCode }))
      return
    }

    const resolution = applyBindingWithConflictResolution(
      settingId,
      normalizedNextCode,
      buildAllHotkeyValues(options.settingsStore, options.hotkeyDefinitions),
    )

    if (resolution.normalizedCode === null) {
      options.setFeedback(settingId, options.t('settings.hotkey.invalidCode', { key: nextCode }))
      return
    }

    Object.entries(resolution.updates).forEach(([nextSettingId, nextSettingValue]) => {
      options.settingsStore.setSettingValue(nextSettingId, nextSettingValue)
    })

    if (!resolution.normalizedCode) {
      options.setFeedback(settingId, options.t('settings.hotkey.unboundHint'))
      return
    }

    if (resolution.conflicts.length === 0) {
      options.setFeedback(settingId, options.t('settings.hotkey.boundHint', { key: resolution.normalizedCode }))
      return
    }

    const replacedLabels = resolution.conflicts
      .map((conflict) => options.resolveSettingLabel(conflict.settingId))
      .join('、')

    options.setFeedback(
      settingId,
      options.t('settings.hotkey.conflictHint', {
        key: resolution.normalizedCode,
        replaced: replacedLabels,
      }),
    )

    resolution.conflicts.forEach((conflict) => {
      options.setFeedback(
        conflict.settingId,
        options.t('settings.hotkey.clearedByConflictHint', {
          by: options.resolveSettingLabel(settingId),
        }),
      )
    })
  }

  function handleHotkeyListChange(settingId: string, nextValue: string | null): void {
    const nextCsv = stringifyHotkeyList(parseHotkeyList(nextValue ?? ''))
    options.settingsStore.setSettingValue(settingId, nextCsv)

    const total = parseHotkeyList(nextCsv).length

    if (total === 0) {
      options.setFeedback(settingId, options.t('settings.hotkey.blacklistClearedHint'))
      return
    }

    options.setFeedback(settingId, options.t('settings.hotkey.blacklistUpdatedHint', { count: total }))
  }

  return {
    handleHotkeyBindingChange,
    handleHotkeyListChange,
  }
}
