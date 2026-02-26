import type {
  BattleSettingCategoryDefinition,
  BattleSettingCategoryId,
  BattleSettingDefinition,
  BattleSettingDependency,
  BattleSettingsCatalog,
  NumberBattleSettingDefinition,
  NumberBattleSettingOption,
  SelectBattleSettingDefinition,
  SelectBattleSettingOption,
} from '@/domain/settings/types'

import {
  FALLBACK_CATEGORIES,
  VALID_CATEGORY_IDS,
} from './constants'
import {
  isRecord,
  isSettingPrimitive,
} from './guards'
import { warnCatalog } from './warnings'

export function parseBooleanField(
  value: unknown,
  fallback: boolean,
  context: string,
): boolean {
  if (typeof value === 'boolean') {
    return value
  }

  warnCatalog(`${context} 不是 boolean，已回退。`, { value, fallback })
  return fallback
}

export function parseNumberField(
  value: unknown,
  fallback: number,
  context: string,
): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  warnCatalog(`${context} 不是有效 number，已回退。`, { value, fallback })
  return fallback
}

export function parseCategoryId(value: unknown): BattleSettingCategoryId | null {
  if (typeof value !== 'string') {
    return null
  }

  if (!VALID_CATEGORY_IDS.has(value as BattleSettingCategoryId)) {
    return null
  }

  return value as BattleSettingCategoryId
}

export function parseStringField(
  value: unknown,
  fallback: string,
  context: string,
): string {
  if (typeof value === 'string') {
    return value.trim()
  }

  warnCatalog(`${context} 不是 string，已回退。`, { value, fallback })
  return fallback
}

export function parseCategories(rawCategories: unknown): BattleSettingCategoryDefinition[] {
  if (!Array.isArray(rawCategories)) {
    warnCatalog('categories 不是数组，已使用默认分类。')
    return [...FALLBACK_CATEGORIES]
  }

  const parsed: BattleSettingCategoryDefinition[] = []
  const seen = new Set<string>()

  rawCategories.forEach((rawCategory, index) => {
    if (!isRecord(rawCategory)) {
      warnCatalog(`categories[${index}] 不是对象，已跳过。`, rawCategory)
      return
    }

    const id = parseCategoryId(rawCategory.id)

    if (!id) {
      warnCatalog(`categories[${index}].id 非法，已跳过。`, rawCategory.id)
      return
    }

    if (seen.has(id)) {
      warnCatalog(`分类 id 重复：${id}，已跳过。`)
      return
    }

    const label = typeof rawCategory.label === 'string' && rawCategory.label.trim()
      ? rawCategory.label.trim()
      : FALLBACK_CATEGORIES.find((item) => item.id === id)?.label ?? id

    seen.add(id)
    parsed.push({
      id,
      label,
    })
  })

  if (parsed.length === 0) {
    warnCatalog('未解析到有效分类，已使用默认分类。')
    return [...FALLBACK_CATEGORIES]
  }

  return parsed
}

export function parseDependency(rawDependency: unknown, settingId: string): BattleSettingDependency | undefined {
  if (rawDependency === undefined) {
    return undefined
  }

  if (!isRecord(rawDependency)) {
    warnCatalog(`设置 ${settingId} 的 dependsOn 非对象，已忽略。`, rawDependency)
    return undefined
  }

  if (typeof rawDependency.settingId !== 'string' || !rawDependency.settingId.trim()) {
    warnCatalog(`设置 ${settingId} 的 dependsOn.settingId 非法，已忽略。`, rawDependency)
    return undefined
  }

  const dependency: BattleSettingDependency = {
    settingId: rawDependency.settingId.trim(),
  }

  if (rawDependency.equals !== undefined) {
    if (!isSettingPrimitive(rawDependency.equals)) {
      warnCatalog(`设置 ${settingId} 的 dependsOn.equals 非法，已忽略 equals 条件。`, rawDependency.equals)
    } else {
      dependency.equals = rawDependency.equals
    }
  }

  return dependency
}

export function parseNumberOptions(rawOptions: unknown, settingId: string): NumberBattleSettingOption[] | undefined {
  if (rawOptions === undefined) {
    return undefined
  }

  if (!Array.isArray(rawOptions)) {
    warnCatalog(`设置 ${settingId} 的 number options 非数组，已忽略。`, rawOptions)
    return undefined
  }

  const options: NumberBattleSettingOption[] = []
  const seen = new Set<number>()

  rawOptions.forEach((rawOption, optionIndex) => {
    if (typeof rawOption === 'number' && Number.isFinite(rawOption)) {
      if (!seen.has(rawOption)) {
        options.push({ value: rawOption })
        seen.add(rawOption)
      }
      return
    }

    if (!isRecord(rawOption)) {
      warnCatalog(`设置 ${settingId} 的 options[${optionIndex}] 非法，已跳过。`, rawOption)
      return
    }

    const optionValue = rawOption.value

    if (typeof optionValue !== 'number' || !Number.isFinite(optionValue)) {
      warnCatalog(`设置 ${settingId} 的 options[${optionIndex}].value 非法，已跳过。`, rawOption)
      return
    }

    if (seen.has(optionValue)) {
      return
    }

    options.push({
      value: optionValue,
      label: typeof rawOption.label === 'string' && rawOption.label.trim() ? rawOption.label.trim() : undefined,
    })
    seen.add(optionValue)
  })

  return options.length > 0 ? options : undefined
}

export function parseSelectOptions(rawOptions: unknown, settingId: string): SelectBattleSettingOption[] {
  if (!Array.isArray(rawOptions)) {
    warnCatalog(`设置 ${settingId} 缺少 select options，已使用降级选项。`)
    return [
      {
        value: 'invalid',
        label: '无效选项',
      },
    ]
  }

  const options: SelectBattleSettingOption[] = []
  const seen = new Set<string>()

  rawOptions.forEach((rawOption, optionIndex) => {
    if (!isRecord(rawOption)) {
      warnCatalog(`设置 ${settingId} 的 select options[${optionIndex}] 非法，已跳过。`, rawOption)
      return
    }

    const value = rawOption.value

    if (typeof value !== 'string' && typeof value !== 'number') {
      warnCatalog(`设置 ${settingId} 的 select options[${optionIndex}].value 非法，已跳过。`, rawOption)
      return
    }

    const key = `${typeof value}:${String(value)}`

    if (seen.has(key)) {
      return
    }

    const label = typeof rawOption.label === 'string' && rawOption.label.trim()
      ? rawOption.label.trim()
      : String(value)

    seen.add(key)
    options.push({
      value,
      label,
    })
  })

  if (options.length > 0) {
    return options
  }

  warnCatalog(`设置 ${settingId} 的 select options 为空，已使用降级选项。`)

  return [
    {
      value: 'invalid',
      label: '无效选项',
    },
  ]
}

export function parseSettings(rawSettings: unknown, categories: BattleSettingCategoryDefinition[]): BattleSettingDefinition[] {
  if (!Array.isArray(rawSettings)) {
    warnCatalog('settings 不是数组，已使用空设置。')
    return []
  }

  const validCategorySet = new Set(categories.map((item) => item.id))
  const parsed: BattleSettingDefinition[] = []
  const seenIds = new Set<string>()

  rawSettings.forEach((rawSetting, index) => {
    if (!isRecord(rawSetting)) {
      warnCatalog(`settings[${index}] 不是对象，已跳过。`, rawSetting)
      return
    }

    const id = typeof rawSetting.id === 'string' ? rawSetting.id.trim() : ''

    if (!id) {
      warnCatalog(`settings[${index}] 缺少有效 id，已跳过。`, rawSetting)
      return
    }

    if (seenIds.has(id)) {
      warnCatalog(`设置 id 重复：${id}，已跳过。`)
      return
    }

    const category = parseCategoryId(rawSetting.category)

    if (!category || !validCategorySet.has(category)) {
      warnCatalog(`设置 ${id} 的 category 非法，已跳过。`, rawSetting.category)
      return
    }

    const label = typeof rawSetting.label === 'string' && rawSetting.label.trim()
      ? rawSetting.label.trim()
      : id

    const visible = parseBooleanField(rawSetting.visible, true, `${id}.visible`)
    const locked = parseBooleanField(rawSetting.locked, false, `${id}.locked`)
    const dependsOn = parseDependency(rawSetting.dependsOn, id)

    const type = rawSetting.type

    if (type === 'boolean') {
      const defaultValue = parseBooleanField(rawSetting.default, false, `${id}.default`)

      parsed.push({
        id,
        category,
        label,
        type: 'boolean',
        default: defaultValue,
        visible,
        locked,
        dependsOn,
      })
      seenIds.add(id)
      return
    }

    if (type === 'number') {
      const defaultValue = parseNumberField(rawSetting.default, 0, `${id}.default`)
      const min = rawSetting.min !== undefined ? parseNumberField(rawSetting.min, defaultValue, `${id}.min`) : undefined
      const max = rawSetting.max !== undefined ? parseNumberField(rawSetting.max, defaultValue, `${id}.max`) : undefined
      const step = rawSetting.step !== undefined ? parseNumberField(rawSetting.step, 1, `${id}.step`) : undefined
      const options = parseNumberOptions(rawSetting.options, id)

      const numberDefinition: NumberBattleSettingDefinition = {
        id,
        category,
        label,
        type: 'number',
        default: defaultValue,
        visible,
        locked,
        dependsOn,
      }

      if (min !== undefined) {
        numberDefinition.min = min
      }

      if (max !== undefined) {
        numberDefinition.max = max
      }

      if (step !== undefined) {
        numberDefinition.step = step
      }

      if (options) {
        numberDefinition.options = options
      }

      parsed.push(numberDefinition)
      seenIds.add(id)
      return
    }

    if (type === 'hotkey') {
      const defaultValue = parseStringField(rawSetting.default, '', `${id}.default`)

      parsed.push({
        id,
        category,
        label,
        type: 'hotkey',
        default: defaultValue,
        visible,
        locked,
        dependsOn,
      })
      seenIds.add(id)
      return
    }

    if (type === 'hotkeyList') {
      const defaultValue = parseStringField(rawSetting.default, '', `${id}.default`)

      parsed.push({
        id,
        category,
        label,
        type: 'hotkeyList',
        default: defaultValue,
        visible,
        locked,
        dependsOn,
      })
      seenIds.add(id)
      return
    }

    if (type === 'select') {
      const options = parseSelectOptions(rawSetting.options, id)
      const defaultCandidate = rawSetting.default
      const hasDefault =
        (typeof defaultCandidate === 'string' || typeof defaultCandidate === 'number')
        && options.some((option) => option.value === defaultCandidate)
      const defaultValue = hasDefault
        ? defaultCandidate
        : options[0].value

      if (!hasDefault) {
        warnCatalog(`设置 ${id} 的 default 不在 options 内，已回退到首项。`, {
          defaultValue: rawSetting.default,
          fallback: options[0].value,
        })
      }

      const selectDefinition: SelectBattleSettingDefinition = {
        id,
        category,
        label,
        type: 'select',
        default: defaultValue,
        visible,
        locked,
        dependsOn,
        options,
      }

      parsed.push(selectDefinition)
      seenIds.add(id)
      return
    }

    warnCatalog(`设置 ${id} 的 type 非法，已跳过。`, rawSetting.type)
  })

  return parsed
}

export function parseCatalog(raw: unknown): BattleSettingsCatalog {
  if (!isRecord(raw)) {
    warnCatalog('catalog 根结构非法，已使用降级配置。')
    return {
      version: 1,
      categories: [...FALLBACK_CATEGORIES],
      settings: [],
    }
  }

  const version = typeof raw.version === 'number' && Number.isFinite(raw.version)
    ? Math.max(1, Math.round(raw.version))
    : 1

  const categories = parseCategories(raw.categories)
  const settings = parseSettings(raw.settings, categories)

  return {
    version,
    categories,
    settings,
  }
}
