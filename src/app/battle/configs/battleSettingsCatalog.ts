import type {
  BattleSettingCategoryId,
  BattleSettingDefinition,
  BattleSettingValue,
  BattleSettingsValueMap,
} from '@/domain/settings/types'

import rawCatalog from './battleSettings.catalog'
import {
  normalizeSettingValueByDefinition,
  parseCatalog,
  resolveDependency,
  warnCatalog,
} from './settingsCatalog'

export const battleSettingsCatalog = parseCatalog(rawCatalog)

const settingDefinitionMap = new Map<string, BattleSettingDefinition>()

battleSettingsCatalog.settings.forEach((definition) => {
  settingDefinitionMap.set(definition.id, definition)
})

const defaultSettingValues: BattleSettingsValueMap = Object.fromEntries(
  battleSettingsCatalog.settings.map((definition) => [definition.id, definition.default]),
)

export function getSettingDefinition(settingId: string): BattleSettingDefinition | null {
  return settingDefinitionMap.get(settingId) ?? null
}

export function getDefaultValues(): BattleSettingsValueMap {
  return {
    ...defaultSettingValues,
  }
}

export function normalizeSettingValue(
  settingId: string,
  value: unknown,
  shouldWarn = true,
): BattleSettingValue | null {
  const definition = getSettingDefinition(settingId)

  if (!definition) {
    if (shouldWarn) {
      warnCatalog(`尝试读写未知设置：${settingId}`)
    }
    return null
  }

  return normalizeSettingValueByDefinition(definition, value, shouldWarn)
}

export function isSettingLocked(settingId: string): boolean {
  const definition = getSettingDefinition(settingId)
  return definition?.locked ?? true
}

export function isSettingVisible(
  settingId: string,
  values: BattleSettingsValueMap,
): boolean {
  const definition = getSettingDefinition(settingId)

  if (!definition || !definition.visible) {
    return false
  }

  return resolveDependency(definition, values, new Set([definition.id]), {
    settingDefinitionMap,
    normalizeSettingValueByDefinition,
  })
}

export function getSettingsByCategory(categoryId: BattleSettingCategoryId): BattleSettingDefinition[] {
  return battleSettingsCatalog.settings.filter((item) => item.category === categoryId)
}

export function readBooleanSetting(
  values: BattleSettingsValueMap,
  settingId: string,
  fallback: boolean,
): boolean {
  const normalized = normalizeSettingValue(settingId, values[settingId], false)
  return typeof normalized === 'boolean' ? normalized : fallback
}

export function readNumberSetting(
  values: BattleSettingsValueMap,
  settingId: string,
  fallback: number,
): number {
  const normalized = normalizeSettingValue(settingId, values[settingId], false)
  return typeof normalized === 'number' ? normalized : fallback
}

export function readStringSetting(
  values: BattleSettingsValueMap,
  settingId: string,
  fallback: string,
): string {
  const normalized = normalizeSettingValue(settingId, values[settingId], false)
  return typeof normalized === 'string' ? normalized : fallback
}
