import {
  battleSettingsCatalog,
  getDefaultValues,
  normalizeSettingValue,
} from '@/app/battle/configs/battleSettingsCatalog'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

interface PersistedSettingsSchema {
  version: number
  values: Record<string, unknown>
}

const SETTINGS_STORAGE_KEY = 'atb:battle-settings'

const LEGACY_SETTING_KEY_MAPPINGS = [
  {
    oldKey: 'gameplay.allowBulletTime',
    newKey: 'mod.bulletTime.enabled',
  },
  {
    oldKey: 'gameplay.allowManualToggleBulletTime',
    newKey: 'mod.bulletTime.allowManualToggle',
  },
  {
    oldKey: 'gameplay.autoBulletTimeWhenReady',
    newKey: 'mod.bulletTime.autoWhenReady',
  },
  {
    oldKey: 'gameplay.autoBulletTimeMode',
    newKey: 'mod.bulletTime.autoMode',
  },
  {
    oldKey: 'gameplay.autoBulletTimeMaxDurationTick',
    newKey: 'mod.bulletTime.autoMaxDurationTick',
  },
] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.localStorage
  }
  catch {
    return null
  }
}

function normalizeValues(
  rawValues: Record<string, unknown>,
  fallbackValues: BattleSettingsValueMap,
): BattleSettingsValueMap {
  const normalizedEntries = Object.entries(fallbackValues).map(([settingId, fallbackValue]) => {
    const hasRawValue = Object.prototype.hasOwnProperty.call(rawValues, settingId)
    const candidateValue = hasRawValue ? rawValues[settingId] : fallbackValue

    const normalizedCandidateValue = normalizeSettingValue(settingId, candidateValue, false)
    const normalizedFallbackValue = normalizeSettingValue(settingId, fallbackValue, false)

    return [
      settingId,
      normalizedCandidateValue ?? normalizedFallbackValue ?? fallbackValue,
    ] as const
  })

  return Object.fromEntries(normalizedEntries) as BattleSettingsValueMap
}

function isPersistedSettingsSchema(value: unknown): value is PersistedSettingsSchema {
  if (!isRecord(value)) {
    return false
  }

  if (typeof value.version !== 'number' || !Number.isFinite(value.version)) {
    return false
  }

  return isRecord(value.values)
}

function applyLegacySettingMappings(rawValues: Record<string, unknown>): Record<string, unknown> {
  const migratedValues: Record<string, unknown> = {
    ...rawValues,
  }

  LEGACY_SETTING_KEY_MAPPINGS.forEach(({ oldKey, newKey }) => {
    const hasNewKey = Object.prototype.hasOwnProperty.call(migratedValues, newKey)

    if (hasNewKey) {
      return
    }

    const hasOldKey = Object.prototype.hasOwnProperty.call(migratedValues, oldKey)

    if (!hasOldKey) {
      return
    }

    migratedValues[newKey] = migratedValues[oldKey]
  })

  return migratedValues
}

export function loadSettings(defaultValues: BattleSettingsValueMap): BattleSettingsValueMap {
  const normalizedDefaults = normalizeValues({}, defaultValues)
  const localStorageRef = getLocalStorage()

  if (!localStorageRef) {
    return normalizedDefaults
  }

  let rawPayload: string | null = null

  try {
    rawPayload = localStorageRef.getItem(SETTINGS_STORAGE_KEY)
  }
  catch {
    return normalizedDefaults
  }

  if (!rawPayload) {
    return normalizedDefaults
  }

  try {
    const parsedPayload = JSON.parse(rawPayload) as unknown

    if (!isPersistedSettingsSchema(parsedPayload)) {
      return normalizedDefaults
    }

    if (parsedPayload.version !== battleSettingsCatalog.version) {
      return normalizedDefaults
    }

    const valuesWithLegacyMappings = applyLegacySettingMappings(parsedPayload.values)
    return normalizeValues(valuesWithLegacyMappings, normalizedDefaults)
  }
  catch {
    return normalizedDefaults
  }
}

export function saveSettings(values: BattleSettingsValueMap): void {
  const localStorageRef = getLocalStorage()

  if (!localStorageRef) {
    return
  }

  const defaultValues = getDefaultValues()
  const normalizedValues = normalizeValues(values, defaultValues)

  const payload: PersistedSettingsSchema = {
    version: battleSettingsCatalog.version,
    values: normalizedValues,
  }

  try {
    localStorageRef.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload))
  }
  catch {
    // ignore localStorage write errors
  }
}
