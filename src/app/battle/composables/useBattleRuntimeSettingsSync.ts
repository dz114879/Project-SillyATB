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
} from '../configs/battleSettingsCatalog'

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
      () => options.settingsValues.value['gameplay.allowBulletTime'],
      () => options.uiState.value.isSlowMotionEnabled,
    ],
    () => {
      const isBulletTimeAllowed = readBooleanSetting(
        options.settingsValues.value,
        'gameplay.allowBulletTime',
        true,
      )

      if (isBulletTimeAllowed || !options.uiState.value.isSlowMotionEnabled) {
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
