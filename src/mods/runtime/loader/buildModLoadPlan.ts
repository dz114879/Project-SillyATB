import type {
  AtbMod,
  DiscoveredMod,
  ModLoadPlan,
} from '../types'

import { sortMods } from './sortMods'
import { validateManifest } from './validateManifest'

export interface BuildModLoadPlanOptions {
  discoveredMods: DiscoveredMod[]
  warnings?: string[]
}

export function createDiscoveredModsFromList(mods: AtbMod[], sourcePrefix = 'injected.mods'): DiscoveredMod[] {
  return mods.map((mod, index) => ({
    sourcePath: `${sourcePrefix}[${index}]`,
    mod,
  }))
}

export function buildModLoadPlan(options: BuildModLoadPlanOptions): ModLoadPlan {
  const validateResult = validateManifest(options.discoveredMods)
  const sortResult = sortMods(validateResult.validMods)

  return {
    discoveredMods: options.discoveredMods,
    validatedMods: validateResult.validMods,
    sortedMods: sortResult.sortedMods,
    warnings: [
      ...(options.warnings ?? []),
      ...validateResult.warnings,
      ...sortResult.warnings,
    ],
    errors: [
      ...validateResult.errors,
      ...sortResult.errors,
    ],
  }
}
