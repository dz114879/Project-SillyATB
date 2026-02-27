export type BattleSettingCategoryId = 'ui' | 'info' | 'gameplay' | 'hotkey' | 'debug' | 'mod'

export type BattleSettingType = 'boolean' | 'number' | 'select' | 'hotkey' | 'hotkeyList'

export type BattleSettingValue = boolean | number | string

export type InterruptMode = 'none' | 'anyDamage' | 'poise'

export interface BattleSettingDependency {
  settingId: string
  equals?: BattleSettingValue
}

export interface BattleSettingCategoryDefinition {
  id: BattleSettingCategoryId
  label: string
}

interface BattleSettingDefinitionBase<TType extends BattleSettingType, TValue extends BattleSettingValue> {
  id: string
  category: BattleSettingCategoryId
  label: string
  description?: string
  type: TType
  default: TValue
  locked: boolean
  visible: boolean
  dependsOn?: BattleSettingDependency
}

export interface BooleanBattleSettingDefinition
  extends BattleSettingDefinitionBase<'boolean', boolean> {}

export interface NumberBattleSettingOption {
  value: number
  label?: string
}

export interface NumberBattleSettingDefinition
  extends BattleSettingDefinitionBase<'number', number> {
  min?: number
  max?: number
  step?: number
  options?: NumberBattleSettingOption[]
}

export interface SelectBattleSettingOption {
  value: string | number
  label: string
}

export interface SelectBattleSettingDefinition
  extends BattleSettingDefinitionBase<'select', string | number> {
  options: SelectBattleSettingOption[]
}

export interface HotkeyBattleSettingDefinition
  extends BattleSettingDefinitionBase<'hotkey', string> {}

export interface HotkeyListBattleSettingDefinition
  extends BattleSettingDefinitionBase<'hotkeyList', string> {}

export type BattleSettingDefinition =
  | BooleanBattleSettingDefinition
  | NumberBattleSettingDefinition
  | SelectBattleSettingDefinition
  | HotkeyBattleSettingDefinition
  | HotkeyListBattleSettingDefinition

export interface BattleSettingsCatalog {
  version: number
  categories: BattleSettingCategoryDefinition[]
  settings: BattleSettingDefinition[]
}

export type BattleSettingsValueMap = Record<string, BattleSettingValue>
