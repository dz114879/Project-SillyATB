import type { ShallowRef } from 'vue'

import type { BattleRuntimeSnapshot } from '../domain/battle/types'

export interface RuntimeBridge {
  push(snapshot: BattleRuntimeSnapshot): void
  clear(): void
}

function cloneSnapshot(snapshot: BattleRuntimeSnapshot): BattleRuntimeSnapshot {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(snapshot)
  }

  return JSON.parse(JSON.stringify(snapshot)) as BattleRuntimeSnapshot
}

export function createRuntimeBridge(target: ShallowRef<BattleRuntimeSnapshot | null>): RuntimeBridge {
  return {
    push(snapshot: BattleRuntimeSnapshot) {
      target.value = cloneSnapshot(snapshot)
    },
    clear() {
      target.value = null
    },
  }
}
