import {
  computed,
  ref,
  type Ref,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type { BattleRuntimeSnapshot } from '@/domain/battle/types'

import type { UseI18nResult } from '../useI18n'

export type BattleOverlayType =
  | 'none'
  | 'settings'
  | 'logs'
  | 'debugStatusApplier'
  | 'debugStatusEditor'
  | 'debugStatModifier'
  | 'roleInfo'

interface UseBattleOverlayOptions {
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
  runtimeSnapshot: Ref<BattleRuntimeSnapshot | null>
  modalLogLimit: number
  pauseBattle: () => void
  t: UseI18nResult['t']
}

interface OpenBattleOverlayOptions {
  autoPause?: boolean
}

export function useBattleOverlay(options: UseBattleOverlayOptions) {
  const activeOverlay = ref<BattleOverlayType>('none')

  const isOverlayOpen = computed(() => activeOverlay.value !== 'none')

  const overlayTitle = computed(() => {
    if (activeOverlay.value === 'settings') {
      return options.t('settings.title')
    }

    if (activeOverlay.value === 'logs') {
      return options.t('logs.modalTitle')
    }

    if (activeOverlay.value === 'debugStatusApplier') {
      return options.t('debugStatusApplier.title')
    }

    if (activeOverlay.value === 'debugStatusEditor') {
      return options.t('debugStatusEditor.title')
    }

    if (activeOverlay.value === 'debugStatModifier') {
      return options.t('debugStatModifier.title')
    }

    if (activeOverlay.value === 'roleInfo') {
      return options.t('roleInfo.title')
    }

    return ''
  })

  function pauseBattleForOverlay(autoPause = true): void {
    if (!autoPause || options.phase.value !== 'running' || options.isPaused.value) {
      return
    }

    options.pauseBattle()
  }

  function openOverlay(
    type: Exclude<BattleOverlayType, 'none'>,
    overlayOptions: OpenBattleOverlayOptions = {},
  ): void {
    activeOverlay.value = type
    pauseBattleForOverlay(overlayOptions.autoPause ?? true)
  }

  function closeOverlay(): void {
    activeOverlay.value = 'none'
  }

  return {
    activeOverlay,
    isOverlayOpen,
    overlayTitle,
    openOverlay,
    closeOverlay,
    pauseBattleForOverlay,
  }
}
