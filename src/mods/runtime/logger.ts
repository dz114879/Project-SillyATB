import type { BattleLogMeta } from '@/domain/battle/types'

import type { ModLogLevel } from './types'

const MOD_SYSTEM_LOG_META: BattleLogMeta = Object.freeze({
  level: 'debug',
  topic: 'mod.runtime',
})

export interface ModLogger {
  debug(message: string, payload?: unknown): void
  info(message: string): void
  warn(message: string): void
  error(message: string, error?: unknown): void
  system(message: string): void
  log(level: ModLogLevel, message: string, error?: unknown): void
}

interface CreateModLoggerOptions {
  appendSystemLog?: (message: string, meta?: BattleLogMeta) => void
  prefix?: string
}

export function createModLogger(options: CreateModLoggerOptions = {}): ModLogger {
  const prefix = options.prefix ?? '[mod-runtime]'

  const emitConsole = (method: 'info' | 'warn' | 'error', message: string, payload?: unknown): void => {
    if (payload === undefined) {
      console[method](`${prefix} ${message}`)
      return
    }

    console[method](`${prefix} ${message}`, payload)
  }

  const log = (level: ModLogLevel, message: string, error?: unknown): void => {
    if (level === 'info') {
      if (import.meta.env.DEV) {
        emitConsole('info', message)
      }
      return
    }

    if (level === 'warn') {
      emitConsole('warn', message)
      return
    }

    emitConsole('error', message, error)
  }

  return {
    debug(message, payload) {
      if (!import.meta.env.DEV) {
        return
      }

      emitConsole('info', `[debug] ${message}`, payload)
    },
    info(message) {
      log('info', message)
    },
    warn(message) {
      log('warn', message)
    },
    error(message, error) {
      log('error', message, error)
    },
    system(message) {
      options.appendSystemLog?.(`[mods] ${message}`, MOD_SYSTEM_LOG_META)
    },
    log,
  }
}
