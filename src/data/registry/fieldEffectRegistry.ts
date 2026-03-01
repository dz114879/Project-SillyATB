import { customFieldEffects } from '@/customData/fieldEffects'
import type { FieldEffectDefinition, FieldEffectId } from '@/domain/battle/types'

import {
  COMMON_FIELD_EFFECT_IDS,
  getCommonFieldEffectById,
} from '../fieldEffects/commonFieldEffects'
import {
  assertUniqueIds,
  cloneValue,
  mergeBuiltinWithCustom,
  normalizeCustomDataBlock,
} from './validators'

interface FieldEffectRegistryBuildResult {
  library: Record<FieldEffectId, FieldEffectDefinition>
  allIds: FieldEffectId[]
}

let modFieldEffectExtensions: FieldEffectDefinition[] = []
let cachedFieldEffectRegistry: FieldEffectRegistryBuildResult | null = null

function buildBuiltinFieldEffects(): FieldEffectDefinition[] {
  return COMMON_FIELD_EFFECT_IDS.map((fieldEffectId) => {
    const definition = getCommonFieldEffectById(fieldEffectId)

    if (!definition) {
      throw new Error(`[registry] builtin 场地效果缺失定义: ${fieldEffectId}`)
    }

    return definition
  })
}

function buildFieldEffectRegistry(): FieldEffectRegistryBuildResult {
  const builtinFieldEffects = buildBuiltinFieldEffects()
  const normalizedCustomBlock = normalizeCustomDataBlock(customFieldEffects, 'src/customData/fieldEffects.ts')
  const mergedFieldEffects = mergeBuiltinWithCustom(builtinFieldEffects, normalizedCustomBlock)
  const mergedWithMods = [
    ...mergedFieldEffects,
    ...cloneValue(modFieldEffectExtensions),
  ]

  assertUniqueIds(mergedWithMods, '场地效果库')

  const library: Record<FieldEffectId, FieldEffectDefinition> = {}

  for (const definition of mergedWithMods) {
    library[definition.id] = cloneValue(definition)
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
