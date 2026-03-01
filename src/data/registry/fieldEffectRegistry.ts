import { customFieldEffects } from '@/customData/fieldEffects'
import type { FieldEffectDefinition, FieldEffectId } from '@/domain/battle/types'

import {
  assertUniqueIds,
  cloneValue,
  mergeBuiltinWithCustom,
  normalizeCustomDataBlock,
  normalizeDisplayName,
} from './validators'

interface FieldEffectRegistryBuildResult {
  library: Record<FieldEffectId, FieldEffectDefinition>
  allIds: FieldEffectId[]
}

let modFieldEffectExtensions: FieldEffectDefinition[] = []
let cachedFieldEffectRegistry: FieldEffectRegistryBuildResult | null = null

function buildFieldEffectRegistry(): FieldEffectRegistryBuildResult {
  const builtinFieldEffects: FieldEffectDefinition[] = []
  const normalizedCustomBlock = normalizeCustomDataBlock(customFieldEffects, 'src/customData/fieldEffects.ts')
  const mergedFieldEffects = mergeBuiltinWithCustom(builtinFieldEffects, normalizedCustomBlock)
  const mergedWithMods = [
    ...mergedFieldEffects,
    ...cloneValue(modFieldEffectExtensions),
  ]

  assertUniqueIds(mergedWithMods, '场地效果库')

  const library: Record<FieldEffectId, FieldEffectDefinition> = {}

  for (const definition of mergedWithMods) {
    const normalizedDefinition = cloneValue(definition)

    normalizedDefinition.name = normalizeDisplayName(
      normalizedDefinition.name,
      `场地效果 ${normalizedDefinition.id}`,
    )

    library[normalizedDefinition.id] = normalizedDefinition
  }

  return {
    library,
    allIds: Object.keys(library) as FieldEffectId[],
  }
}

function getFieldEffectRegistry(): FieldEffectRegistryBuildResult {
  if (!cachedFieldEffectRegistry) {
    cachedFieldEffectRegistry = buildFieldEffectRegistry()
  }

  return cachedFieldEffectRegistry
}

export function setModFieldEffectExtensions(fieldEffects: FieldEffectDefinition[]): void {
  modFieldEffectExtensions = cloneValue(fieldEffects)
  cachedFieldEffectRegistry = null
}

export function getFieldEffectById(fieldEffectId: FieldEffectId): FieldEffectDefinition | null {
  const definition = getFieldEffectRegistry().library[fieldEffectId]
  return definition ? cloneValue(definition) : null
}

export function getAllFieldEffectIds(): FieldEffectId[] {
  return [...getFieldEffectRegistry().allIds]
}
