import type {
  BattleSettingDefinition,
  BattleSettingValue,
  BattleSettingsValueMap,
} from '@/domain/settings/types'

import { warnCatalog } from './warnings'

export interface ResolveDependencyOptions {
  settingDefinitionMap: ReadonlyMap<string, BattleSettingDefinition>
  normalizeSettingValueByDefinition: (
    definition: BattleSettingDefinition,
    value: unknown,
    shouldWarn: boolean,
  ) => BattleSettingValue
}

export function resolveDependency(
  definition: BattleSettingDefinition,
  values: BattleSettingsValueMap,
  visiting: Set<string>,
  options: ResolveDependencyOptions,
): boolean {
  if (!definition.dependsOn) {
    return true
  }

  const dependency = definition.dependsOn
  const parentDefinition = options.settingDefinitionMap.get(dependency.settingId)

  if (!parentDefinition) {
    warnCatalog(`设置 ${definition.id} 依赖了不存在的父项：${dependency.settingId}。`)
    return false
  }

  if (visiting.has(parentDefinition.id)) {
    warnCatalog(`检测到设置依赖循环：${[...visiting, parentDefinition.id].join(' -> ')}`)
    return false
  }

  const nestedVisiting = new Set(visiting)
  nestedVisiting.add(parentDefinition.id)

  if (!parentDefinition.visible) {
    return false
  }

  if (!resolveDependency(parentDefinition, values, nestedVisiting, options)) {
    return false
  }

  const expectedValue = dependency.equals ?? true
  const parentRawValue = values[parentDefinition.id]
  const parentNormalizedValue = options.normalizeSettingValueByDefinition(parentDefinition, parentRawValue, false)

  return parentNormalizedValue === expectedValue
}
