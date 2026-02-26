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
  normalizeCustomDataBlock,
} from './validators'

interface StatusRegistryBuildResult {
  library: Record<StatusEffectId, StatusEffect>
  allIds: StatusEffectId[]
}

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

  assertUniqueIds(mergedStatusEffects, '状态库')

  const library: Record<StatusEffectId, StatusEffect> = {}

  for (const statusEffect of mergedStatusEffects) {
    library[statusEffect.id] = cloneValue(statusEffect)
  }

  return {
    library,
    allIds: Object.keys(library) as StatusEffectId[],
  }
}

const statusRegistry = buildStatusRegistry()

export function getStatusEffectById(statusEffectId: StatusEffectId): StatusEffect | null {
  const statusEffect = statusRegistry.library[statusEffectId]
  return statusEffect ? cloneValue(statusEffect) : null
}

export function getAllStatusEffectIds(): StatusEffectId[] {
  return [...statusRegistry.allIds]
}
