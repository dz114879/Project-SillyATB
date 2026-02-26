import type { EffectExecutor } from '@/engine/events/skillEffects/executors/types'

export type CustomEffectExecutor = EffectExecutor

export interface RegistrySourceMeta {
  modId: string
  modVersion: string
}

export interface CustomEffectExecutorRegistryEntry {
  executorId: string
  executor: CustomEffectExecutor
  source?: RegistrySourceMeta
}

export interface RegisterCustomEffectExecutorOptions {
  override?: boolean
  source?: RegistrySourceMeta
}

export type RegisterCustomEffectExecutorStatus = 'registered' | 'overridden' | 'skipped'

export interface RegisterCustomEffectExecutorResult {
  status: RegisterCustomEffectExecutorStatus
  entry: CustomEffectExecutorRegistryEntry
  previousEntry?: CustomEffectExecutorRegistryEntry
  unregister: () => void
}

export interface CustomEffectExecutorRegistry {
  register: (
    executorId: string,
    executor: CustomEffectExecutor,
    options?: RegisterCustomEffectExecutorOptions,
  ) => RegisterCustomEffectExecutorResult
  get: (executorId: string) => CustomEffectExecutor | null
  getEntry: (executorId: string) => CustomEffectExecutorRegistryEntry | null
  listEntries: () => CustomEffectExecutorRegistryEntry[]
  clear: () => void
}

function normalizeExecutorId(executorId: string): string {
  const normalizedExecutorId = executorId.trim()

  if (!normalizedExecutorId) {
    throw new Error('[mod-runtime] registerCustomEffectExecutor 失败：executorId 不能为空字符串。')
  }

  return normalizedExecutorId
}

const NOOP_UNREGISTER = () => {}

export function createCustomEffectExecutorRegistry(): CustomEffectExecutorRegistry {
  const entryByExecutorId = new Map<string, CustomEffectExecutorRegistryEntry>()

  return {
    register(executorId, executor, options = {}) {
      const normalizedExecutorId = normalizeExecutorId(executorId)
      const shouldOverride = options.override ?? true
      const previousEntry = entryByExecutorId.get(normalizedExecutorId)

      if (previousEntry && !shouldOverride) {
        return {
          status: 'skipped',
          entry: previousEntry,
          previousEntry,
          unregister: NOOP_UNREGISTER,
        }
      }

      const nextEntry: CustomEffectExecutorRegistryEntry = {
        executorId: normalizedExecutorId,
        executor,
        source: options.source,
      }

      entryByExecutorId.set(normalizedExecutorId, nextEntry)

      const unregister = () => {
        const currentEntry = entryByExecutorId.get(normalizedExecutorId)

        if (currentEntry !== nextEntry) {
          return
        }

        if (previousEntry) {
          entryByExecutorId.set(normalizedExecutorId, previousEntry)
          return
        }

        entryByExecutorId.delete(normalizedExecutorId)
      }

      return {
        status: previousEntry ? 'overridden' : 'registered',
        entry: nextEntry,
        previousEntry,
        unregister,
      }
    },
    get(executorId) {
      const normalizedExecutorId = normalizeExecutorId(executorId)
      return entryByExecutorId.get(normalizedExecutorId)?.executor ?? null
    },
    getEntry(executorId) {
      const normalizedExecutorId = normalizeExecutorId(executorId)
      return entryByExecutorId.get(normalizedExecutorId) ?? null
    },
    listEntries() {
      return [...entryByExecutorId.values()]
    },
    clear() {
      entryByExecutorId.clear()
    },
  }
}
