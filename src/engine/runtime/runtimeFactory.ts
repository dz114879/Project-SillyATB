import type { BattleState, Character } from '../../domain/battle/types'
import { clampTimeScale } from '../../domain/battle/tickTiming'

export function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }

  return JSON.parse(JSON.stringify(value)) as T
}

export { clampTimeScale }

export function createInitialState(participants: Character[], timeScale: number): BattleState {
  return {
    phase: 'idle',
    currentTick: 0,
    timeScale,
    participants,
    fieldState: null,
    eventQueue: [],
    pendingCommands: [],
    battleLog: [],
    winnerId: null,
    battleConclusion: 'none',
    battleConclusionActorId: null,
  }
}
