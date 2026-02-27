import {
  onBeforeUnmount,
  onMounted,
  type Ref,
} from 'vue'

import type { BattleSettingValue } from '@/domain/settings/types'
import {
  createBattleEngine,
  type BattleEngine,
} from '@/engine/battleEngine'
import { enabledMods } from '@/mods/enabledMods'

interface BattleEngineLifecycleStoreActions {
  bindEngine: (engine: BattleEngine) => void
  unbindEngine: () => void
}

interface UseBattleEngineLifecycleOptions {
  battleStore: BattleEngineLifecycleStoreActions
  timeScale: Ref<number>
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  resetUiState?: () => void
}

export function useBattleEngineLifecycle(options: UseBattleEngineLifecycleOptions): void {
  onMounted(() => {
    options.resetUiState?.()

    options.battleStore.bindEngine(
      createBattleEngine({
        timeScale: options.timeScale.value,
        getSettingValue: options.getSettingValue,
        mods: enabledMods,
      }),
    )
  })

  onBeforeUnmount(() => {
    options.battleStore.unbindEngine()
    options.resetUiState?.()
  })
}
