import {
  computed,
  ref,
  watch,
  type Ref,
} from 'vue'

import { readBooleanSetting } from '@/app/battle/configs/battleSettingsCatalog'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

interface UseBattleEntryGateOptions {
  isReady: Ref<boolean>
  settingsValues: Ref<BattleSettingsValueMap>
}

export function useBattleEntryGate(options: UseBattleEntryGateOptions) {
  const hasConfirmedEnterBattle = ref(false)
  const hasEnteredBattleView = ref(false)

  const shouldRequireEnterBattleButton = computed(() => {
    return readBooleanSetting(
      options.settingsValues.value,
      'ui.requireEnterBattleButton',
      false,
    )
  })

  const canUnlockBattleView = computed(() => {
    return options.isReady.value
      && (!shouldRequireEnterBattleButton.value || hasConfirmedEnterBattle.value)
  })

  const shouldRenderBattleView = computed(() => {
    return hasEnteredBattleView.value || canUnlockBattleView.value
  })

  const shouldShowEnterBattleButton = computed(() => {
    return !hasEnteredBattleView.value
      && options.isReady.value
      && shouldRequireEnterBattleButton.value
      && !hasConfirmedEnterBattle.value
  })

  watch(
    canUnlockBattleView,
    (nextCanUnlockBattleView) => {
      if (!nextCanUnlockBattleView) {
        return
      }

      hasEnteredBattleView.value = true
    },
    {
      immediate: true,
    },
  )

  function handleEnterBattle(): void {
    if (!options.isReady.value) {
      return
    }

    hasConfirmedEnterBattle.value = true
  }

  return {
    shouldRenderBattleView,
    shouldShowEnterBattleButton,
    handleEnterBattle,
  }
}
