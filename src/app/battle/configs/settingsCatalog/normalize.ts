import type {
  BattleSettingDefinition,
  BattleSettingValue,
  NumberBattleSettingDefinition,
} from '@/domain/settings/types'

import {
  normalizeKeyCode,
  parseHotkeyList,
  stringifyHotkeyList,
} from '@/app/battle/hotkeys/hotkeyBinding'
import { warnCatalog } from './warnings'

export function clampNumber(value: number, definition: NumberBattleSettingDefinition): number {
  let normalized = value

  if (typeof definition.min === 'number') {
    normalized = Math.max(definition.min, normalized)
  }

  if (typeof definition.max === 'number') {
    normalized = Math.min(definition.max, normalized)
  }

  if (typeof definition.step === 'number' && Number.isFinite(definition.step) && definition.step > 0) {
    const base = typeof definition.min === 'number' ? definition.min : 0
    const offset = normalized - base
    normalized = base + Math.round(offset / definition.step) * definition.step
    normalized = Number(normalized.toFixed(6))

    if (typeof definition.min === 'number') {
      normalized = Math.max(definition.min, normalized)
    }

    if (typeof definition.max === 'number') {
      normalized = Math.min(definition.max, normalized)
    }
  }

  return normalized
}

export function normalizeSettingValueByDefinition(
  definition: BattleSettingDefinition,
  value: unknown,
  shouldWarn: boolean,
): BattleSettingValue {
  if (definition.type === 'boolean') {
    if (typeof value === 'boolean') {
      return value
    }

    if (shouldWarn) {
      warnCatalog(`设置 ${definition.id} 读取到非法布尔值，已回退 default。`, { value })
    }
    return definition.default
  }

  if (definition.type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      if (shouldWarn) {
        warnCatalog(`设置 ${definition.id} 读取到非法数字，已回退 default。`, { value })
      }
      return definition.default
    }

    if (definition.options && definition.options.length > 0) {
      const matchedOption = definition.options.find((option) => option.value === value)

      if (!matchedOption) {
        if (shouldWarn) {
          warnCatalog(`设置 ${definition.id} 不在候选 options 中，已回退 default。`, { value })
        }
        return definition.default
      }

      return matchedOption.value
    }

    return clampNumber(value, definition)
  }

  if (definition.type === 'hotkey') {
    if (typeof value === 'string') {
      const normalized = normalizeKeyCode(value)

      if (normalized !== null) {
        return normalized
      }
    }

    if (shouldWarn) {
      warnCatalog(`设置 ${definition.id} 读取到非法快捷键值，已回退 default。`, { value })
    }

    return normalizeKeyCode(definition.default) ?? ''
  }

  if (definition.type === 'hotkeyList') {
    if (typeof value === 'string') {
      return stringifyHotkeyList(parseHotkeyList(value))
    }

    if (shouldWarn) {
      warnCatalog(`设置 ${definition.id} 读取到非法快捷键列表，已回退 default。`, { value })
    }

    return stringifyHotkeyList(parseHotkeyList(definition.default))
  }

  const matchedOption = definition.options.find((option) => option.value === value)

  if (matchedOption) {
    return matchedOption.value
  }

  if (shouldWarn) {
    warnCatalog(`设置 ${definition.id} 读取到非法枚举值，已回退 default。`, { value })
  }

  return definition.default
}
