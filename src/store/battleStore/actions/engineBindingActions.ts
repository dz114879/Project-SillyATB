import { markRaw } from 'vue'

import type { BattleRuntimeSnapshot } from '@/domain/battle/types'
import type { BattleEngine } from '@/engine/battleEngine'

import type {
  BattleStoreContext,
  EngineBindingActions,
} from '../types'

function resetBattleStoreState(context: BattleStoreContext): void {
  context.phase.value = 'idle'
  context.winnerId.value = null
  context.battleConclusion.value = 'none'
  context.battleConclusionActorId.value = null
  context.isPaused.value = false
}

export function createEngineBindingActions(context: BattleStoreContext): EngineBindingActions {
  function pushRuntimeSnapshot(snapshot: BattleRuntimeSnapshot): void {
    context.runtimeBridge.push(snapshot)
    context.phase.value = snapshot.phase
    context.winnerId.value = snapshot.winnerId
    context.battleConclusion.value = snapshot.battleConclusion
    context.battleConclusionActorId.value = snapshot.battleConclusionActorId
  }

  function cleanupSubscription(): void {
    if (!context.unsubscribeSnapshot.value) {
      return
    }

    context.unsubscribeSnapshot.value()
    context.unsubscribeSnapshot.value = null
  }

  function bindEngine(instance: BattleEngine): void {
    cleanupSubscription()
    context.engine.value?.stop()

    context.engine.value = markRaw(instance)
    context.unsubscribeSnapshot.value = instance.subscribe((snapshot) => {
      pushRuntimeSnapshot(snapshot)
    })

    resetBattleStoreState(context)
    context.runtimeBridge.clear()

    pushRuntimeSnapshot(instance.getSnapshot())
  }

  function unbindEngine(): void {
    cleanupSubscription()

    context.engine.value?.stop()
    context.engine.value = null

    resetBattleStoreState(context)
    context.runtimeBridge.clear()
  }

  return {
    cleanupSubscription,
    bindEngine,
    unbindEngine,
    pushRuntimeSnapshot,
  }
}
