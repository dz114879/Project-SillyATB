import { computed, type Ref } from 'vue'

import {
  MAX_TIME_SCALE,
  MIN_TIME_SCALE,
} from '@/domain/battle/constants'
import type { BattlePhase } from '@/domain/battle/enums'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import {
  battleUiConfig,
  type BattleControlAction,
  type BattleControlItem,
} from '../configs/battleUi.config'
import {
  getSettingDefinition,
  readBooleanSetting,
} from '../configs/battleSettingsCatalog'
import type { UseI18nResult } from '../useI18n'
import { BULLET_TIME_DEFAULTS, BULLET_TIME_SETTING_IDS } from '@/mods/builtInMods/bulletTime/settings'

interface BattleControlStoreActions {
  startBattle: () => void
  stopBattle: () => void
  restartBattle: () => void
  pauseBattle: () => void
  resumeBattle: () => void
  stepBattle: () => void
  setTimeScale: (nextTimeScale: number) => void
}

interface BattleControlUiState {
  isSlowMotionEnabled: boolean
}

interface UseBattleControlsOptions {
  battleStore: BattleControlStoreActions
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
  timeScale: Ref<number>
  uiState: Ref<BattleControlUiState>
  settingsValues: Ref<BattleSettingsValueMap>
  setSlowMotionEnabled: (isEnabled: boolean) => void
  t: UseI18nResult['t']
}

export function useBattleControls(options: UseBattleControlsOptions) {
  const controlContext = computed(() => ({
    phase: options.phase.value,
    isPaused: options.isPaused.value,
    timeScale: options.timeScale.value,
  }))

  const allowManualPause = computed(() => {
    return readBooleanSetting(options.settingsValues.value, 'gameplay.allowManualPause', true)
  })

  const allowStep = computed(() => {
    return readBooleanSetting(options.settingsValues.value, 'gameplay.allowStep', true)
  })

  const allowManualTimeScale = computed(() => {
    return readBooleanSetting(options.settingsValues.value, 'gameplay.allowManualTimeScale', true)
  })

  const isBulletTimeModRegistered = getSettingDefinition(BULLET_TIME_SETTING_IDS.enabled) !== null

  const allowBulletTime = computed(() => {
    if (!isBulletTimeModRegistered) {
      return false
    }

    return readBooleanSetting(
      options.settingsValues.value,
      BULLET_TIME_SETTING_IDS.enabled,
      BULLET_TIME_DEFAULTS.enabled,
    )
  })

  const allowManualToggleBulletTime = computed(() => {
    if (!allowBulletTime.value) {
      return false
    }

    return readBooleanSetting(
      options.settingsValues.value,
      BULLET_TIME_SETTING_IDS.allowManualToggle,
      BULLET_TIME_DEFAULTS.allowManualToggle,
    )
  })

  const controlItems = computed(() => {
    return [...battleUiConfig.controls]
      .filter((item) => item.visible?.(controlContext.value) ?? true)
      .filter((item) => {
        if (item.action === 'togglePause') {
          return allowManualPause.value
        }

        if (item.action === 'step') {
          return allowStep.value
        }

        if (item.action === 'timeScaleDown' || item.action === 'timeScaleUp') {
          return allowManualTimeScale.value
        }

        if (item.action === 'toggleSlowMotion') {
          return allowManualToggleBulletTime.value
        }

        return true
      })
      .sort((left, right) => left.order - right.order)
  })

  function resolveControlLabel(item: BattleControlItem): string {
    if (item.action === 'togglePause') {
      return options.isPaused.value ? options.t('controls.resume') : options.t('controls.pause')
    }

    if (item.action === 'toggleSlowMotion') {
      return options.uiState.value.isSlowMotionEnabled ? options.t('controls.slowMotionOff') : options.t('controls.slowMotionOn')
    }

    return options.t(item.labelKey)
  }

  function isControlDisabled(item: BattleControlItem): boolean {
    return item.disabledWhen?.(controlContext.value) ?? false
  }

  function increaseTimeScale(): void {
    const next = Number((Math.min(MAX_TIME_SCALE, options.timeScale.value + 0.1)).toFixed(2))
    options.battleStore.setTimeScale(next)
  }

  function decreaseTimeScale(): void {
    const next = Number((Math.max(MIN_TIME_SCALE, options.timeScale.value - 0.1)).toFixed(2))
    options.battleStore.setTimeScale(next)
  }

  function togglePause(): void {
    if (!allowManualPause.value) {
      return
    }

    if (options.isPaused.value) {
      options.battleStore.resumeBattle()
      return
    }

    options.battleStore.pauseBattle()
  }

  function toggleSlowMotion(): void {
    if (!allowManualToggleBulletTime.value) {
      return
    }

    if (options.uiState.value.isSlowMotionEnabled) {
      options.setSlowMotionEnabled(false)
      options.battleStore.setTimeScale(battleUiConfig.slowMotion.normalTimeScale)
      return
    }

    options.setSlowMotionEnabled(true)
    options.battleStore.setTimeScale(battleUiConfig.slowMotion.enabledTimeScale)
  }

  function handleControlAction(action: BattleControlAction): void {
    switch (action) {
      case 'start':
        options.battleStore.startBattle()
        return
      case 'stop':
        options.battleStore.stopBattle()
        return
      case 'restart':
        options.battleStore.restartBattle()
        return
      case 'togglePause':
        togglePause()
        return
      case 'step':
        if (!allowStep.value) {
          return
        }
        options.battleStore.stepBattle()
        return
      case 'timeScaleDown':
        if (!allowManualTimeScale.value) {
          return
        }
        decreaseTimeScale()
        return
      case 'timeScaleUp':
        if (!allowManualTimeScale.value) {
          return
        }
        increaseTimeScale()
        return
      case 'toggleSlowMotion':
        toggleSlowMotion()
        return
      default:
        return
    }
  }

  return {
    controlItems,
    resolveControlLabel,
    isControlDisabled,
    handleControlAction,
  }
}
