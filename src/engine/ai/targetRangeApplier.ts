import type { Character } from '../../domain/battle/types'
import { normalizeTargetRange } from '../systems/targetRangeUtils'

export interface ApplyTargetRangeResult {
  applied: boolean
  normalizedTargetRange: number | null
}

export function applyAiTargetRange(participant: Character, rawTargetRange: number | null): ApplyTargetRangeResult {
  if (rawTargetRange === null) {
    return {
      applied: false,
      normalizedTargetRange: null,
    }
  }

  const normalizedTargetRange = normalizeTargetRange(rawTargetRange)

  if (normalizedTargetRange === null) {
    return {
      applied: false,
      normalizedTargetRange: null,
    }
  }

  if (participant.targetRange === normalizedTargetRange) {
    return {
      applied: false,
      normalizedTargetRange,
    }
  }

  participant.targetRange = normalizedTargetRange

  return {
    applied: true,
    normalizedTargetRange,
  }
}
