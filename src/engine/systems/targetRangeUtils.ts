import {
  TARGET_RANGE_MAX,
  TARGET_RANGE_MIN,
  TARGET_RANGE_STEP,
} from '../../domain/battle/constants'

export function clampTargetRange(range: number): number {
  return Math.min(TARGET_RANGE_MAX, Math.max(TARGET_RANGE_MIN, range))
}

export function snapTargetRange(range: number): number {
  return Math.round(range / TARGET_RANGE_STEP) * TARGET_RANGE_STEP
}

export function normalizeTargetRange(nextRange: number): number | null {
  if (!Number.isFinite(nextRange)) {
    return null
  }

  const clampedRange = clampTargetRange(nextRange)
  const snappedRange = snapTargetRange(clampedRange)

  return clampTargetRange(snappedRange)
}
