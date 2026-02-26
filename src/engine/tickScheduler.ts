import {
  DEFAULT_TIME_SCALE,
} from '../domain/battle/constants'
import { getTickDurationMs } from '../domain/battle/tickTiming'

export interface TickScheduler {
  start(): void
  stop(): void
  isRunning(): boolean
}

export interface CreateTickSchedulerOptions {
  onTick: () => void
  getTimeScale?: () => number
}

export function createTickScheduler(options: CreateTickSchedulerOptions): TickScheduler {
  const getTimeScale = options.getTimeScale ?? (() => DEFAULT_TIME_SCALE)

  let running = false
  let timer: ReturnType<typeof setTimeout> | null = null

  const scheduleNext = () => {
    if (!running) {
      return
    }

    const delay = getTickDurationMs(getTimeScale())

    timer = setTimeout(() => {
      if (!running) {
        return
      }

      options.onTick()
      scheduleNext()
    }, delay)
  }

  return {
    start() {
      if (running) {
        return
      }

      running = true
      scheduleNext()
    },
    stop() {
      running = false

      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    },
    isRunning() {
      return running
    },
  }
}
