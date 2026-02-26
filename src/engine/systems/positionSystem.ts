import { BATTLE_DISTANCE_HARD_CAP } from '../../domain/battle/constants'
import type { Character } from '../../domain/battle/types'

interface ResolveNonOverlapPositionOptions {
  previousPosition: number
  candidatePosition: number
  opponentPosition: number
  minDistance: number
}

export interface ForcedMovePositionResult {
  from: number
  to: number
  requestedDelta: number
  appliedDelta: number
}

interface ResolveHardCapPositionOptions {
  previousPosition: number
  candidatePosition: number
  opponentPosition: number
  maxDistance: number
}

export function resolveNonOverlapPosition(options: ResolveNonOverlapPositionOptions): number {
  const candidatePosition = Number.isFinite(options.candidatePosition)
    ? options.candidatePosition
    : options.previousPosition
  const minDistance = Math.max(0, options.minDistance)

  if (minDistance <= 0) {
    return candidatePosition
  }

  const distance = Math.abs(candidatePosition - options.opponentPosition)

  if (distance >= minDistance) {
    return candidatePosition
  }

  const preferLeft = options.previousPosition <= options.opponentPosition

  return preferLeft
    ? options.opponentPosition - minDistance
    : options.opponentPosition + minDistance
}

function resolveHardCapPosition(options: ResolveHardCapPositionOptions): number {
  const maxDistance = Math.max(0, options.maxDistance)
  const distance = Math.abs(options.candidatePosition - options.opponentPosition)

  if (distance <= maxDistance) {
    return options.candidatePosition
  }

  const preferLeft = options.candidatePosition < options.opponentPosition
    || (options.candidatePosition === options.opponentPosition && options.previousPosition <= options.opponentPosition)

  return preferLeft
    ? options.opponentPosition - maxDistance
    : options.opponentPosition + maxDistance
}

export function resolveForcedMovePosition(self: Character, opponent: Character, distanceDelta: number): ForcedMovePositionResult {
  const requestedDelta = Number.isFinite(distanceDelta) ? Math.trunc(distanceDelta) : 0
  const from = self.position
  const minDistance = Math.max(0, self.size + opponent.size)
  const maxDistance = Math.max(minDistance, BATTLE_DISTANCE_HARD_CAP)

  if (requestedDelta === 0) {
    return {
      from,
      to: from,
      requestedDelta,
      appliedDelta: 0,
    }
  }

  const moveDirectionWhenAway = self.position <= opponent.position ? -1 : 1
  const candidatePosition = from + (moveDirectionWhenAway * requestedDelta)
  const nonOverlapPosition = resolveNonOverlapPosition({
    previousPosition: from,
    candidatePosition,
    opponentPosition: opponent.position,
    minDistance,
  })
  const nextPosition = resolveHardCapPosition({
    previousPosition: from,
    candidatePosition: nonOverlapPosition,
    opponentPosition: opponent.position,
    maxDistance,
  })

  const fromDistance = Math.abs(from - opponent.position)
  const toDistance = Math.abs(nextPosition - opponent.position)

  return {
    from,
    to: nextPosition,
    requestedDelta,
    appliedDelta: toDistance - fromDistance,
  }
}
