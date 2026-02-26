import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import {
  readBooleanSetting,
  readNumberSetting,
} from '../configs/battleSettingsCatalog'

interface UseBattleAutoStartOptions {
  phase: Ref<BattlePhase>
  settingsValues: Ref<BattleSettingsValueMap>
  startBattle: () => void
}

export function useBattleAutoStart(options: UseBattleAutoStartOptions): void {
  const hasConsumedAutoStart = ref(false)
  const isMounted = ref(false)
  const autoStartDelayMs = computed(() => {
    const delaySec = readNumberSetting(
      options.settingsValues.value,
      'gameplay.autoStartBattleDelaySec',
      0,
    )

    return Math.max(0, delaySec * 1000)
  })

  const isAutoStartEnabled = computed(() => {
    return readBooleanSetting(
      options.settingsValues.value,
      'gameplay.autoStartBattle',
      false,
    )
  })

  let autoStartTimer: ReturnType<typeof setTimeout> | null = null

  function clearAutoStartTimer(): void {
    if (autoStartTimer === null) {
      return
    }

    clearTimeout(autoStartTimer)
    autoStartTimer = null
  }

  function scheduleAutoStart(): void {
    clearAutoStartTimer()

    autoStartTimer = setTimeout(() => {
      autoStartTimer = null

      if (hasConsumedAutoStart.value) {
        return
      }

      if (options.phase.value !== 'idle') {
        return
      }

      options.startBattle()
      hasConsumedAutoStart.value = true
    }, autoStartDelayMs.value)
  }

  watch(
    () => options.phase.value,
    (nextPhase, previousPhase) => {
      if (nextPhase !== 'running' || previousPhase === 'running') {
        return
      }

      hasConsumedAutoStart.value = true
      clearAutoStartTimer()
    },
    {
      immediate: true,
    },
  )

  watch(
    [
      () => options.phase.value,
      () => isAutoStartEnabled.value,
      () => autoStartDelayMs.value,
      () => isMounted.value,
      () => hasConsumedAutoStart.value,
    ],
    ([phase, isEnabled, _delayMs, mounted, consumed]) => {
      if (consumed || !mounted || !isEnabled || phase !== 'idle') {
        clearAutoStartTimer()
        return
      }

      scheduleAutoStart()
    },
    {
      immediate: true,
    },
  )

  onMounted(() => {
    isMounted.value = true
  })

  onBeforeUnmount(() => {
    clearAutoStartTimer()
  })
}
