import {
  computed,
  type Ref,
} from 'vue'

import { resolveStatusEffectIcon } from '@/data/assets/statusEffectIconAssets'
import type {
  Character,
  StatusEffect,
} from '@/domain/battle/types'

export interface ArenaStatusViewModel {
  key: string
  id: string
  name: string
  iconUrl: string | null
  durationText: string
  fallbackText: string
  stackText: string
  stackCount: number
  categoryText: string
  flavorDescription: string
  detailDescription: string
  hasDetailDescription: boolean
}

export interface UseArenaStatusModelsOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
  showAllyArenaStatuses: Ref<boolean>
  showEnemyArenaStatuses: Ref<boolean>
}

function formatStatusDuration(statusEffect: StatusEffect): string {
  if (statusEffect.durationType === 'tick') {
    return `${statusEffect.duration}T`
  }

  if (statusEffect.durationType === 'action') {
    return `${statusEffect.duration}A`
  }

  return `${statusEffect.duration}E`
}

function formatStatusFallbackText(statusName: string): string {
  const normalizedName = statusName.trim()

  if (!normalizedName) {
    return '?'
  }

  return normalizedName.slice(0, 2).toUpperCase()
}

function normalizeStatusDescription(description: string | undefined): string {
  return typeof description === 'string' ? description.trim() : ''
}

function formatStatusCategory(statusEffect: StatusEffect): string {
  if (statusEffect.tags.includes('buff')) {
    return '增益'
  }

  if (statusEffect.tags.includes('debuff')) {
    return '减益'
  }

  return '状态'
}

function resolveStatusStackCount(statusEffect: StatusEffect): number {
  if (typeof statusEffect.stacks !== 'number' || statusEffect.stacks <= 1) {
    return 1
  }

  return Math.max(1, Math.floor(statusEffect.stacks))
}

function toArenaStatusViewModels(statusEffects: StatusEffect[]): ArenaStatusViewModel[] {
  return statusEffects
    .filter((statusEffect) => statusEffect.visible)
    .map((statusEffect, index) => {
      const detailDescription = normalizeStatusDescription(statusEffect.detailDescription)
      const stackCount = resolveStatusStackCount(statusEffect)

      return {
        key: `${statusEffect.id}_${index}`,
        id: statusEffect.id,
        name: statusEffect.name,
        iconUrl: resolveStatusEffectIcon(statusEffect.id),
        durationText: formatStatusDuration(statusEffect),
        fallbackText: formatStatusFallbackText(statusEffect.name),
        stackText: stackCount > 1 ? `x${stackCount}` : '',
        stackCount,
        categoryText: formatStatusCategory(statusEffect),
        flavorDescription: normalizeStatusDescription(statusEffect.flavorDescription),
        detailDescription,
        hasDetailDescription: detailDescription.length > 0,
      }
    })
}

export function useArenaStatusModels(options: UseArenaStatusModelsOptions) {
  const allyArenaStatuses = computed<ArenaStatusViewModel[]>(() => {
    if (!options.allyParticipant.value || !options.showAllyArenaStatuses.value) {
      return []
    }

    return toArenaStatusViewModels(options.allyParticipant.value.statusEffects)
  })

  const enemyArenaStatuses = computed<ArenaStatusViewModel[]>(() => {
    if (!options.enemyParticipant.value || !options.showEnemyArenaStatuses.value) {
      return []
    }

    return toArenaStatusViewModels(options.enemyParticipant.value.statusEffects)
  })

  return {
    allyArenaStatuses,
    enemyArenaStatuses,
  }
}
