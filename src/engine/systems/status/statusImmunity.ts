import { matchTagsByRule } from '../../../domain/battle/tagMatch'
import type { Character, StatusEffect, StatusImmunityConfig } from '../../../domain/battle/types'
import type { EffectSourceInstance } from '../effects/effectSources'
import type { StatusImmunityCheckResult } from './statusTypes'
import { cloneStatusEffect, getStatusEffectStackCount } from './statusShared'

export interface StatusImmunitySource {
  type: 'status' | 'field'
  sourceName: string
  immunity?: StatusImmunityConfig
  stackCount: number
  originStatusEffect?: StatusEffect
}

export interface CheckStatusImmunityOptions {
  sources?: StatusImmunitySource[]
  effectSources?: EffectSourceInstance[]
  filterSource?: (source: StatusImmunitySource) => boolean
}

function buildStatusImmunitySourceFromStatus(statusEffect: StatusEffect): StatusImmunitySource {
  return {
    type: 'status',
    sourceName: statusEffect.name,
    immunity: statusEffect.immunity,
    stackCount: getStatusEffectStackCount(statusEffect),
    originStatusEffect: statusEffect,
  }
}

function buildStatusImmunitySourceFromEffectSource(source: EffectSourceInstance): StatusImmunitySource {
  return {
    type: source.type,
    sourceName: source.sourceName,
    immunity: source.immunity,
    stackCount: source.stackCount,
    originStatusEffect: source.originStatusEffect,
  }
}

export function checkStatusImmunity(
  target: Character,
  incomingStatusEffect: StatusEffect,
  options: CheckStatusImmunityOptions = {},
): StatusImmunityCheckResult {
  const sources =
    options.sources
    ?? (options.effectSources
      ? options.effectSources.map(buildStatusImmunitySourceFromEffectSource)
      : target.statusEffects.map(buildStatusImmunitySourceFromStatus))

  for (const source of sources) {
    if (options.filterSource && !options.filterSource(source)) {
      continue
    }

    if (source.stackCount <= 0) {
      continue
    }

    const immunity = source.immunity

    if (!immunity) {
      continue
    }

    if (immunity.all) {
      return {
        immune: true,
        sourceStatusEffect: source.originStatusEffect ? cloneStatusEffect(source.originStatusEffect) : undefined,
        reason: `${target.name} 受 ${source.sourceName} 影响，免疫所有状态。`,
      }
    }

    if (Array.isArray(immunity.byIds) && immunity.byIds.includes(incomingStatusEffect.id)) {
      return {
        immune: true,
        sourceStatusEffect: source.originStatusEffect ? cloneStatusEffect(source.originStatusEffect) : undefined,
        reason: `${target.name} 受 ${source.sourceName} 影响，免疫状态 ${incomingStatusEffect.name}。`,
      }
    }

    if (matchTagsByRule(incomingStatusEffect.tags, immunity.byTags)) {
      return {
        immune: true,
        sourceStatusEffect: source.originStatusEffect ? cloneStatusEffect(source.originStatusEffect) : undefined,
        reason: `${target.name} 受 ${source.sourceName} 影响，免疫标签匹配状态。`,
      }
    }
  }

  return {
    immune: false,
  }
}
