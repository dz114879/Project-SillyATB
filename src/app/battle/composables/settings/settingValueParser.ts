import type {
  BattleSettingDefinition,
  BattleSettingValue,
} from '@/domain/settings/types'

export function toSettingValue(
  definition: BattleSettingDefinition,
  rawValue: string | number | boolean | null,
): BattleSettingValue | null {
  if (rawValue === null) {
    return null
  }

  if (definition.type === 'boolean') {
    return typeof rawValue === 'boolean' ? rawValue : null
  }

  if (definition.type === 'number') {
    return typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null
  }

  if (definition.type === 'hotkey' || definition.type === 'hotkeyList') {
    return typeof rawValue === 'string' ? rawValue : null
  }

  return typeof rawValue === 'string' || typeof rawValue === 'number' ? rawValue : null
}
