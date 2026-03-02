interface ClampDurationOptions {
  min?: number
  max?: number
  fallback?: number
}

interface ClampStacksOptions {
  min?: number
  fallback?: number
}

export function toFiniteNumber(value: unknown, fallback: number): number {
  const normalizedValue = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(normalizedValue) ? normalizedValue : fallback
}

export function clampDuration(value: unknown, options: ClampDurationOptions = {}): number {
  const min = Number.isFinite(options.min) ? Math.floor(options.min as number) : 0
  const max = Number.isFinite(options.max) ? Math.floor(options.max as number) : 9999
  const fallback = Number.isFinite(options.fallback) ? Math.floor(options.fallback as number) : min
  const normalizedValue = toFiniteNumber(value, fallback)

  return Math.min(max, Math.max(min, Math.floor(normalizedValue)))
}

export function clampStacks(value: unknown, max: number, options: ClampStacksOptions = {}): number {
  const min = Number.isFinite(options.min) ? Math.floor(options.min as number) : 1
  const normalizedMax = Number.isFinite(max)
    ? Math.max(min, Math.floor(max))
    : min
  const fallback = Number.isFinite(options.fallback)
    ? Math.floor(options.fallback as number)
    : min
  const normalizedValue = toFiniteNumber(value, fallback)

  return Math.min(normalizedMax, Math.max(min, Math.floor(normalizedValue)))
}
