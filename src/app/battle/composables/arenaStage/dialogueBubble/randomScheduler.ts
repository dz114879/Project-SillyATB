export interface RandomSchedulerState {
  nextRandomTimerId: number | null
  randomBlockedUntil: number
}

export interface RandomScheduler {
  readonly state: RandomSchedulerState
  scheduleNextRandom(minIntervalMs: number, maxIntervalMs: number, onTrigger: () => void): void
  blockRandomFor(durationMs: number): void
  cancelAllTimers(): void
  reset(): void
}

interface CreateRandomSchedulerOptions {
  random?: () => number
  now?: () => number
}

function resolvePositiveMs(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0
  }

  return Math.round(value)
}

function resolveInterval(
  minIntervalMs: number,
  maxIntervalMs: number,
  random: () => number,
): number {
  const safeMin = resolvePositiveMs(minIntervalMs)
  const safeMax = resolvePositiveMs(maxIntervalMs)

  if (safeMin === safeMax) {
    return safeMin
  }

  const lower = Math.min(safeMin, safeMax)
  const upper = Math.max(safeMin, safeMax)

  return lower + Math.floor(random() * ((upper - lower) + 1))
}

export function createRandomScheduler(options: CreateRandomSchedulerOptions = {}): RandomScheduler {
  const random = options.random ?? Math.random
  const now = options.now ?? Date.now

  const state: RandomSchedulerState = {
    nextRandomTimerId: null,
    randomBlockedUntil: 0,
  }

  const clearTimer = () => {
    if (typeof window === 'undefined') {
      state.nextRandomTimerId = null
      return
    }

    if (state.nextRandomTimerId !== null) {
      window.clearTimeout(state.nextRandomTimerId)
      state.nextRandomTimerId = null
    }
  }

  return {
    state,
    scheduleNextRandom(minIntervalMs, maxIntervalMs, onTrigger) {
      clearTimer()

      if (typeof window === 'undefined') {
        return
      }

      const delay = resolveInterval(minIntervalMs, maxIntervalMs, random)

      state.nextRandomTimerId = window.setTimeout(() => {
        state.nextRandomTimerId = null

        if (now() < state.randomBlockedUntil) {
          this.scheduleNextRandom(minIntervalMs, maxIntervalMs, onTrigger)
          return
        }

        onTrigger()
      }, delay)
    },
    blockRandomFor(durationMs) {
      const cooldownDuration = resolvePositiveMs(durationMs)

      if (cooldownDuration <= 0) {
        return
      }

      state.randomBlockedUntil = Math.max(state.randomBlockedUntil, now() + cooldownDuration)
    },
    cancelAllTimers() {
      clearTimer()
    },
    reset() {
      clearTimer()
      state.randomBlockedUntil = 0
    },
  }
}
