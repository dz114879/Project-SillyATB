import { computed, type Ref } from 'vue'

import { readBooleanSetting } from '@/app/battle/configs/battleSettingsCatalog'
import { battleUiConfig } from '@/app/battle/configs/battleUi.config'
import type {
  BattleDebugToolContext,
  BattleDebugToolItem,
} from '@/app/battle/configs/battleUi.config'
import type { BattlePhase } from '@/domain/battle/enums'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

interface UseBattleDebugConsoleOptions {
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
  settingsValues: Ref<BattleSettingsValueMap>
}

export function useBattleDebugConsole(options: UseBattleDebugConsoleOptions) {
  const debugToolContext = computed<BattleDebugToolContext>(() => ({
    phase: options.phase.value,
    isPaused: options.isPaused.value,
  }))

  const isDebugConsoleEnabled = computed(() => {
    const debugEnabled = readBooleanSetting(options.settingsValues.value, 'debug.enabled', false)

    if (!debugEnabled) {
      return false
    }

    return readBooleanSetting(options.settingsValues.value, 'debug.enableDebugConsole', false)
  })

  const debugTools = computed<BattleDebugToolItem[]>(() => {
    if (!isDebugConsoleEnabled.value) {
      return []
    }

    return [...battleUiConfig.debugTools]
      .filter((item) => item.visible?.(debugToolContext.value) ?? true)
      .sort((left, right) => left.order - right.order)
  })

  function isDebugToolDisabled(item: BattleDebugToolItem): boolean {
    if (options.phase.value !== 'running') {
      return true
    }

    return item.disabledWhen?.(debugToolContext.value) ?? false
  }

  return {
    isDebugConsoleEnabled,
    debugTools,
    isDebugToolDisabled,
  }
}
