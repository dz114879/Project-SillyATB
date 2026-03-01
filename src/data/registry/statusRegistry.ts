import { customStatusEffects } from '@/customData/statusEffects'
import type {
  StatusEffect,
  StatusEffectId,
} from '@/domain/battle/types'

import {
  COMMON_STATUS_EFFECT_IDS,
  getCommonStatusEffectById,
} from '../statusEffects/commonStatusEffects'
import {
  assertUniqueIds,
  cloneValue,
  mergeBuiltinWithCustom,
  normalizeDisplayName,
  normalizeCustomDataBlock,
} from './validators'

interface StatusRegistryBuildResult {
  library: Record<StatusEffectId, StatusEffect>
  allIds: StatusEffectId[]
}

let modStatusEffectExtensions: StatusEffect[] = []
let cachedStatusRegistry: StatusRegistryBuildResult | null = null

function buildBuiltinStatusEffects(): StatusEffect[] {
  return COMMON_STATUS_EFFECT_IDS.map((statusEffectId) => {
    const statusEffect = getCommonStatusEffectById(statusEffectId)

    if (!statusEffect) {
      throw new Error(`[registry] builtin 状态缺失定义: ${statusEffectId}`)
    }

    return statusEffect
  })
}

function buildStatusRegistry(): StatusRegistryBuildResult {
  const builtinStatusEffects = buildBuiltinStatusEffects()
  const normalizedCustomBlock = normalizeCustomDataBlock(customStatusEffects, 'src/customData/statusEffects.ts')
  const mergedStatusEffects = mergeBuiltinWithCustom(builtinStatusEffects, normalizedCustomBlock)
  const mergedWithMods = [
    ...mergedStatusEffects,
    ...cloneValue(modStatusEffectExtensions),
  ]

  assertUniqueIds(mergedWithMods, '状态库')

  const library: Record<StatusEffectId, StatusEffect> = {}

  for (const statusEffect of mergedWithMods) {
    const normalizedStatusEffect = cloneValue(statusEffect)

    normalizedStatusEffect.name = normalizeDisplayName(
      normalizedStatusEffect.name,
      `状态 ${normalizedStatusEffect.id}`,
    )

    library[normalizedStatusEffect.id] = normalizedStatusEffect
  }

  return {
    library,
    allIds: Object.keys(library) as StatusEffectId[],
  }
}

function getStatusRegistry(): StatusRegistryBuildResult {
  if (!cachedStatusRegistry) {
    cachedStatusRegistry = buildStatusRegistry()
  }

  return cachedStatusRegistry
}

export function setModStatusEffectExtensions(statusEffects: StatusEffect[]): void {
  modStatusEffectExtensions = cloneValue(statusEffects)
  cachedStatusRegistry = null
}

export function getStatusEffectById(statusEffectId: StatusEffectId): StatusEffect | null {
  const statusEffect = getStatusRegistry().library[statusEffectId]
  return statusEffect ? cloneValue(statusEffect) : null
}

export function getAllStatusEffectIds(): StatusEffectId[] {
  return [...getStatusRegistry().allIds]
}
