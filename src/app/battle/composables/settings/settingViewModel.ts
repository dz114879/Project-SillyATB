import type { UiSelectOption } from '@/components/ui/UiSelect.vue'
import type {
  BattleSettingCategoryId,
  BattleSettingDefinition,
  NumberBattleSettingDefinition,
} from '@/domain/settings/types'
import { DIALOGUE_BUBBLE_SETTING_IDS } from '@/mods/builtInMods/dialogueBubble/settings'

import type {
  BattleSettingControlType,
  BattleSettingItemViewModel,
  BattleSettingsStoreActions,
  BattleSettingsTranslator,
} from './types'

const sliderSettingWhitelist = new Set<string>([
  'ui.commandPanelWidthOffset',
  'gameplay.autoStartBattleDelaySec',
  DIALOGUE_BUBBLE_SETTING_IDS.visibleDurationMs,
  DIALOGUE_BUBBLE_SETTING_IDS.randomMinIntervalMs,
  DIALOGUE_BUBBLE_SETTING_IDS.randomMaxIntervalMs,
  DIALOGUE_BUBBLE_SETTING_IDS.randomCooldownAfterNonRandomMs,
])

function buildNumberOptions(definition: NumberBattleSettingDefinition): UiSelectOption[] {
  if (definition.options && definition.options.length > 0) {
    return definition.options.map((option) => ({
      value: option.value,
      label: option.label ?? String(option.value),
    }))
  }

  if (
    typeof definition.min !== 'number'
    || typeof definition.max !== 'number'
    || typeof definition.step !== 'number'
    || definition.step <= 0
  ) {
    return [
      {
        value: definition.default,
        label: String(definition.default),
      },
    ]
  }

  const options: UiSelectOption[] = []

  for (let value = definition.min; value <= definition.max + 1e-6; value += definition.step) {
    const normalizedValue = Number(value.toFixed(6))

    options.push({
      value: normalizedValue,
      label: String(normalizedValue),
    })
  }

  return options
}

export function resolveSettingOptions(
  definition: BattleSettingDefinition,
  t: BattleSettingsTranslator,
): UiSelectOption[] {
  if (definition.type === 'number') {
    return buildNumberOptions(definition)
  }

  if (definition.type === 'boolean') {
    return [
      {
        value: true,
        label: t('common.yes'),
      },
      {
        value: false,
        label: t('common.no'),
      },
    ]
  }

  if (definition.type === 'hotkey' || definition.type === 'hotkeyList') {
    return []
  }

  return definition.options.map((option) => ({
    value: option.value,
    label: option.label,
  }))
}

export function resolveControlType(definition: BattleSettingDefinition): BattleSettingControlType {
  if (definition.type === 'hotkey') {
    return 'hotkey'
  }

  if (definition.type === 'hotkeyList') {
    return 'hotkeyList'
  }

  if (definition.type !== 'number') {
    return 'select'
  }

  const hasSliderRange =
    typeof definition.min === 'number'
    && typeof definition.max === 'number'
    && typeof definition.step === 'number'
    && definition.step > 0

  if (!sliderSettingWhitelist.has(definition.id) || !hasSliderRange) {
    return 'select'
  }

  return 'slider'
}

export function resolveIndentLevel(
  definition: BattleSettingDefinition,
  definitionMap: Map<string, BattleSettingDefinition>,
  cache: Map<string, number>,
  visiting: Set<string>,
): number {
  const cached = cache.get(definition.id)

  if (cached !== undefined) {
    return cached
  }

  if (!definition.dependsOn) {
    cache.set(definition.id, 0)
    return 0
  }

  const parentDefinition = definitionMap.get(definition.dependsOn.settingId)

  if (!parentDefinition || visiting.has(parentDefinition.id)) {
    cache.set(definition.id, 0)
    return 0
  }

  const nestedVisiting = new Set(visiting)
  nestedVisiting.add(parentDefinition.id)

  const parentIndentLevel = resolveIndentLevel(parentDefinition, definitionMap, cache, nestedVisiting)
  const indentLevel = Math.max(0, Math.min(6, parentIndentLevel + 1))
  cache.set(definition.id, indentLevel)

  return indentLevel
}

interface BuildSettingItemsOptions {
  settings: BattleSettingDefinition[]
  activeCategoryId: BattleSettingCategoryId
  settingsStore: BattleSettingsStoreActions
  settingDefinitionMap: Map<string, BattleSettingDefinition>
  t: BattleSettingsTranslator
}

export function buildSettingItems(options: BuildSettingItemsOptions): BattleSettingItemViewModel[] {
  const indentLevelCache = new Map<string, number>()

  return options.settings
    .filter((setting) => setting.category === options.activeCategoryId)
    .filter((setting) => options.settingsStore.isSettingVisible(setting.id))
    .map((setting) => {
      const value = options.settingsStore.getSettingValue(setting.id) ?? setting.default
      const controlType = resolveControlType(setting)
      const optionsList = controlType === 'slider'
        ? []
        : resolveSettingOptions(setting, options.t)

      return {
        id: setting.id,
        label: setting.label,
        type: setting.type,
        value,
        locked: setting.locked,
        options: optionsList,
        indentLevel: resolveIndentLevel(
          setting,
          options.settingDefinitionMap,
          indentLevelCache,
          new Set([setting.id]),
        ),
        controlType,
        min: setting.type === 'number' ? setting.min : undefined,
        max: setting.type === 'number' ? setting.max : undefined,
        step: setting.type === 'number' ? setting.step : undefined,
      }
    })
}
