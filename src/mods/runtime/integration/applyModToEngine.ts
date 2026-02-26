import type { BattlePhase } from '@/domain/battle/enums'

import type { ModRuntime } from './createModRuntime'

export interface ModEngineLifecycleIntegration {
  onBeforeStart: (phase: BattlePhase) => void
  onAfterStop: () => void
}

export function applyModToEngine(modRuntime: ModRuntime): ModEngineLifecycleIntegration {
  return {
    onBeforeStart(phase) {
      if (phase === 'ended') {
        modRuntime.teardown()
      }

      modRuntime.setup()
    },
    onAfterStop() {
      modRuntime.teardown()
    },
  }
}
