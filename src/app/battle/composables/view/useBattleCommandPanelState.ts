import {
  computed,
  ref,
  watch,
  type Ref,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type { Character } from '@/domain/battle/types'

interface UseBattleCommandPanelStateOptions {
  phase: Ref<BattlePhase>
  allyParticipant: Ref<Character | null>
  isCommandPanelVisible: Ref<boolean>
}

export function useBattleCommandPanelState(options: UseBattleCommandPanelStateOptions) {
  const isCommandPanelForcedOpen = ref(false)

  const isCommandPanelVisibleActual = computed(() => {
    if (!options.allyParticipant.value || options.phase.value !== 'running') {
      return false
    }

    return options.isCommandPanelVisible.value || isCommandPanelForcedOpen.value
  })

  watch(
    [options.phase, options.allyParticipant],
    ([nextPhase, nextAllyParticipant]) => {
      if (nextPhase !== 'running' || !nextAllyParticipant) {
        isCommandPanelForcedOpen.value = false
      }
    },
    {
      immediate: true,
    },
  )

  function forceOpenCommandPanel(): void {
    if (!options.allyParticipant.value || options.phase.value !== 'running') {
      return
    }

    isCommandPanelForcedOpen.value = true
  }

  function handleCommandIssued(): void {
    isCommandPanelForcedOpen.value = false
  }

  return {
    isCommandPanelForcedOpen,
    isCommandPanelVisibleActual,
    forceOpenCommandPanel,
    handleCommandIssued,
  }
}
