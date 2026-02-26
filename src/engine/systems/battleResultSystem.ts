import type { Character } from '../../domain/battle/types'

export interface BattleOutcome {
  ended: boolean
  winner: Character | null
  isDraw: boolean
}

export function resolveBattleOutcome(participants: Character[]): BattleOutcome {
  const aliveAllies = participants.filter((participant) => participant.role === 'ally' && !participant.isDefeated)
  const aliveEnemies = participants.filter((participant) => participant.role === 'enemy' && !participant.isDefeated)

  if (aliveAllies.length > 0 && aliveEnemies.length > 0) {
    return {
      ended: false,
      winner: null,
      isDraw: false,
    }
  }

  const winner = aliveAllies[0] ?? aliveEnemies[0] ?? null

  return {
    ended: true,
    winner,
    isDraw: winner === null,
  }
}
