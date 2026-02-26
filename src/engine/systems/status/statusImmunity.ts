import { matchTagsByRule } from '../../../domain/battle/tagMatch'
import type { Character, StatusEffect } from '../../../domain/battle/types'
import type { StatusImmunityCheckResult } from './statusTypes'
import { cloneStatusEffect, getStatusEffectStackCount } from './statusShared'

export function checkStatusImmunity(target: Character, incomingStatusEffect: StatusEffect): StatusImmunityCheckResult {
  for (const statusEffect of target.statusEffects) {
    if (getStatusEffectStackCount(statusEffect) <= 0) {
      continue
    }

    const immunity = statusEffect.immunity

    if (!immunity) {
      continue
    }

    if (immunity.all) {
      return {
        immune: true,
        sourceStatusEffect: cloneStatusEffect(statusEffect),
        reason: `${target.name} 受 ${statusEffect.name} 影响，免疫所有状态。`,
      }
    }

    if (Array.isArray(immunity.byIds) && immunity.byIds.includes(incomingStatusEffect.id)) {
      return {
        immune: true,
        sourceStatusEffect: cloneStatusEffect(statusEffect),
        reason: `${target.name} 受 ${statusEffect.name} 影响，免疫状态 ${incomingStatusEffect.name}。`,
      }
    }

    if (matchTagsByRule(incomingStatusEffect.tags, immunity.byTags)) {
      return {
        immune: true,
        sourceStatusEffect: cloneStatusEffect(statusEffect),
        reason: `${target.name} 受 ${statusEffect.name} 影响，免疫标签匹配状态。`,
      }
    }
  }

  return {
    immune: false,
  }
}
