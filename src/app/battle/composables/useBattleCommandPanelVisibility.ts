import {
  computed,
  type Ref,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type { Character } from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import { readStringSetting } from '../configs/battleSettingsCatalog'
import type { CommandPanelUiConfig } from '../configs/battleUi.config'

interface UseBattleCommandPanelVisibilityOptions {
  phase: Ref<BattlePhase>
  allyParticipant: Ref<Character | null>
  settingsValues: Ref<BattleSettingsValueMap>
  config: CommandPanelUiConfig
}

export function useBattleCommandPanelVisibility(options: UseBattleCommandPanelVisibilityOptions) {
  const isCommandPanelVisible = computed(() => {
    if (!options.allyParticipant.value || options.phase.value !== 'running') {
      return false
    }

    const visibilityMode = readStringSetting(
      options.settingsValues.value,
      'ui.commandPanelVisibility',
      'ready',
    )

    if (visibilityMode === 'always') {
      return true
    }

    if (visibilityMode === 'ready') {
      return options.allyParticipant.value.chargeState === 'ready'
    }

    return !options.config.showOnlyWhenReady || options.allyParticipant.value.chargeState === 'ready'
  })

  return {
    isCommandPanelVisible,
  }
}
