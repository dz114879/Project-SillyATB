import type { BattleSettingValue } from '@/domain/settings/types'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isSettingPrimitive(value: unknown): value is BattleSettingValue {
  return typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string'
}
