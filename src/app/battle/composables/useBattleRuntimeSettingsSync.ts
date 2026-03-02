import {
  watch,
  type Ref,
} from 'vue'

import {
  DEFAULT_TIME_SCALE,
} from '@/domain/battle/constants'
import { clampTimeScale } from '@/domain/battle/tickTiming'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import {
  readBooleanSetting,
  readNumberSetting,
  getSettingDefinition,
} from '../configs/battleSettingsCatalog'
import { BULLET_TIME_DEFAULTS, BULLET_TIME_SETTING_IDS } from '@/mods/builtInMods/bulletTime/settings'

interface RuntimeSettingsUiState {
  isSlowMotionEnabled: boolean
}

interface UseBattleRuntimeSettingsSyncOptions {
  settingsValues: Ref<BattleSettingsValueMap>
  uiState: Ref<RuntimeSettingsUiState>
  setTimeScale: (nextTimeScale: number) => void
  setSlowMotionEnabled: (isEnabled: boolean) => void
}

export function useBattleRuntimeSettingsSync(options: UseBattleRuntimeSettingsSyncOptions): void {
  const isBulletTimeModRegistered = getSettingDefinition(BULLET_TIME_SETTING_IDS.enabled) !== null

  const resolveDefaultTimeScale = (): number => {
    const configuredValue = readNumberSetting(
      options.settingsValues.value,
      'gameplay.defaultTimeScale',
      DEFAULT_TIME_SCALE,
    )

    return clampTimeScale(configuredValue)
  }

  watch(
    () => options.settingsValues.value['gameplay.defaultTimeScale'],
    () => {
      options.setTimeScale(resolveDefaultTimeScale())
    },
    {
      immediate: true,
    },
  )

  watch(
    [
      () => options.settingsValues.value[BULLET_TIME_SETTING_IDS.enabled],
      () => options.uiState.value.isSlowMotionEnabled,
    ],
    () => {
      const isBulletTimeAllowed = readBooleanSetting(
        options.settingsValues.value,
        BULLET_TIME_SETTING_IDS.enabled,
        BULLET_TIME_DEFAULTS.enabled,
      )
      const isBulletTimeEffectivelyAllowed = isBulletTimeModRegistered && isBulletTimeAllowed

      if (isBulletTimeEffectivelyAllowed || !options.uiState.value.isSlowMotionEnabled) {
        return
      }

      options.setSlowMotionEnabled(false)
      options.setTimeScale(resolveDefaultTimeScale())
    },
    {
      immediate: true,
    },
  )
}
