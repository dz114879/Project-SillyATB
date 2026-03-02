import { computed, type Ref } from 'vue'

import { resolveFieldEffectIcon } from '@/data/assets/fieldEffectIconAssets'
import { getFieldEffectById } from '@/data/registry'
import type { BattlePhase } from '@/domain/battle/enums'
import type {
  BattleConclusion,
  BattleRuntimeSnapshot,
  Character,
  FieldState,
} from '@/domain/battle/types'

import type { UseI18nResult } from '../useI18n'

interface UseBattleParticipantsOptions {
  participants: Ref<Character[]>
  runtimeSnapshot: Ref<BattleRuntimeSnapshot | null>
  phase: Ref<BattlePhase>
  winnerId: Ref<number | null>
  battleConclusion: Ref<BattleConclusion>
  battleConclusionActorId: Ref<number | null>
  t: UseI18nResult['t']
}


export type BattleFieldStateViewModel = FieldState & {
  iconUrl: string | null
}

export function useBattleParticipants(options: UseBattleParticipantsOptions) {
  const allyParticipant = computed(() => {
    return options.participants.value.find((participant) => participant.role === 'ally') ?? null
  })

  const enemyParticipant = computed(() => {
    return options.participants.value.find((participant) => participant.role === 'enemy') ?? null
  })

  const currentTick = computed(() => options.runtimeSnapshot.value?.currentTick ?? 0)

  const battleDistance = computed(() => {
    if (!allyParticipant.value || !enemyParticipant.value) {
      return 0
    }

    return Math.abs(allyParticipant.value.position - enemyParticipant.value.position)
  })

  const phaseLabel = computed(() => {
    return options.t(`phase.${options.phase.value}`)
  })

  const winnerName = computed(() => {
    if (options.winnerId.value === null) {
      return options.t('battle.noWinner')
    }

    const winner = options.participants.value.find((participant) => participant.id === options.winnerId.value)
    return winner?.name ?? options.t('common.unknown')
  })

  const battleResultLabel = computed(() => {
    if (options.battleConclusion.value === 'escape') {
      const escapeActor = options.participants.value
        .find((participant) => participant.id === options.battleConclusionActorId.value)

      if (escapeActor?.role === 'ally') {
        return options.t('battle.escapeByAlly')
      }

      if (escapeActor?.role === 'enemy') {
        return options.t('battle.escapeByEnemy')
      }

      return options.t('battle.noWinner')
    }

    if (options.battleConclusion.value === 'draw' || options.battleConclusion.value === 'stopped') {
      return options.t('battle.noWinner')
    }

    return winnerName.value
  })

  const fieldState = computed<BattleFieldStateViewModel | null>(() => {
    const nextFieldState = options.runtimeSnapshot.value?.fieldState

    if (!nextFieldState) {
      return null
    }

    const fieldEffectId = nextFieldState.effectId ?? nextFieldState.id
    const definition = fieldEffectId ? getFieldEffectById(fieldEffectId) : null
    const name = definition?.name ?? nextFieldState.name
    const iconId = definition?.iconId ?? nextFieldState.iconId
    const flavorDescription = definition?.flavorDescription ?? nextFieldState.flavorDescription
    const detailDescription = definition?.detailDescription ?? nextFieldState.detailDescription

    return {
      ...nextFieldState,
      effectId: fieldEffectId ?? nextFieldState.effectId,
      name,
      iconId,
      flavorDescription,
      detailDescription,
      iconUrl: resolveFieldEffectIcon(fieldEffectId ?? nextFieldState.id, iconId),
    }
  })

  return {
    allyParticipant,
    enemyParticipant,
    currentTick,
    battleDistance,
    phaseLabel,
    winnerName,
    battleResultLabel,
    fieldState,
  }
}
