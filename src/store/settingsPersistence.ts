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

    return normalizeValues(parsedPayload.values, normalizedDefaults)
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
