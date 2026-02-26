import type { Character } from '../../domain/battle/types'
import { calculateEffectiveDistance } from '../systems/command/targeting'

function sortByEffectiveDistance(caster: Character, candidates: Character[]): Character[] {
  return [...candidates].sort((left, right) => {
    const leftDistance = calculateEffectiveDistance(caster, left)
    const rightDistance = calculateEffectiveDistance(caster, right)

    if (leftDistance !== rightDistance) {
      return leftDistance - rightDistance
    }

    return left.id - right.id
  })
}

export function resolvePrimaryTarget(participants: Character[], caster: Character): Character | null {
  const candidates = participants.filter(
    (participant) => participant.role !== caster.role && !participant.isDefeated,
  )

  return sortByEffectiveDistance(caster, candidates)[0] ?? null
}
