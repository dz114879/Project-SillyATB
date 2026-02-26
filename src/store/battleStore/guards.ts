import type { BattlePhase } from '@/domain/battle/enums'
import type { BattleEngine } from '@/engine/battleEngine'

export function normalizeParticipantId(rawParticipantId: number): number | null {
  if (!Number.isFinite(rawParticipantId)) {
    return null
  }

  const normalized = Math.floor(rawParticipantId)

  if (normalized < 0) {
    return null
  }

  return normalized
}

export function isEngineReady(engine: BattleEngine | null): engine is BattleEngine {
  return engine !== null
}

export function isBattleRunning(phase: BattlePhase): boolean {
  return phase === 'running'
}
