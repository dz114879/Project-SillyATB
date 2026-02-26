import {
  DEFAULT_TIME_SCALE,
  LOGIC_TPS,
  MAX_TIME_SCALE,
  MIN_EFFECTIVE_TPS,
  MIN_TIME_SCALE,
} from './constants'

export function clampTimeScale(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_TIME_SCALE
  }

  return Math.min(MAX_TIME_SCALE, Math.max(MIN_TIME_SCALE, value))
}

export function getEffectiveTPS(timeScale: number): number {
  const normalizedScale = clampTimeScale(timeScale)
  const scaledTPS = Math.round(LOGIC_TPS * normalizedScale)

  return Math.max(MIN_EFFECTIVE_TPS, scaledTPS)
}

export function getTickDurationMs(timeScale: number): number {
  return 1000 / getEffectiveTPS(timeScale)
}
