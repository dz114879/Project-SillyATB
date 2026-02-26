import type {
  BattleEvent,
  BattleLogMeta,
  Character,
  FieldState,
  SetFieldStateResult,
} from '@/domain/battle/types'

import type { RegistrySourceMeta } from './customEffectExecutorRegistry'

type TickSystemCreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

export interface TickSystemPayload {
  currentTick: number
  participants: Character[]
  createEvent: TickSystemCreateEvent
  enqueueEvent: (event: BattleEvent) => void
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  getFieldState: () => FieldState | null
  setFieldState: (nextFieldState: FieldState) => SetFieldStateResult
  clearFieldState: (reason?: string) => FieldState | null
}

export type ModTickSystem = (payload: TickSystemPayload) => void

export interface TickSystemRegistryEntry {
  systemId: string
  system: ModTickSystem
  source?: RegistrySourceMeta
}

export interface RegisterTickSystemOptions {
  override?: boolean
  source?: RegistrySourceMeta
}

export type RegisterTickSystemStatus = 'registered' | 'overridden' | 'skipped'

export interface RegisterTickSystemResult {
  status: RegisterTickSystemStatus
  entry: TickSystemRegistryEntry
  previousEntry?: TickSystemRegistryEntry
  unregister: () => void
}

export interface TickSystemRegistry {
  register: (
    systemId: string,
    system: ModTickSystem,
    options?: RegisterTickSystemOptions,
  ) => RegisterTickSystemResult
  get: (systemId: string) => ModTickSystem | null
  listEntries: () => TickSystemRegistryEntry[]
  clear: () => void
}

function normalizeSystemId(systemId: string): string {
  const normalizedSystemId = systemId.trim()

  if (!normalizedSystemId) {
    throw new Error('[mod-runtime] registerTickSystem 失败：systemId 不能为空字符串。')
  }

  return normalizedSystemId
}

const NOOP_UNREGISTER = () => {}

export function createTickSystemRegistry(): TickSystemRegistry {
  const entryBySystemId = new Map<string, TickSystemRegistryEntry>()

  return {
    register(systemId, system, options = {}) {
      const normalizedSystemId = normalizeSystemId(systemId)
      const shouldOverride = options.override ?? true
      const previousEntry = entryBySystemId.get(normalizedSystemId)

      if (previousEntry && !shouldOverride) {
        return {
          status: 'skipped',
          entry: previousEntry,
          previousEntry,
          unregister: NOOP_UNREGISTER,
        }
      }

      const nextEntry: TickSystemRegistryEntry = {
        systemId: normalizedSystemId,
        system,
        source: options.source,
      }

      entryBySystemId.set(normalizedSystemId, nextEntry)

      const unregister = () => {
        const currentEntry = entryBySystemId.get(normalizedSystemId)

        if (currentEntry !== nextEntry) {
          return
        }

        if (previousEntry) {
          entryBySystemId.set(normalizedSystemId, previousEntry)
          return
        }

        entryBySystemId.delete(normalizedSystemId)
      }

      return {
        status: previousEntry ? 'overridden' : 'registered',
        entry: nextEntry,
        previousEntry,
        unregister,
      }
    },
    get(systemId) {
      const normalizedSystemId = normalizeSystemId(systemId)
      return entryBySystemId.get(normalizedSystemId)?.system ?? null
    },
    listEntries() {
      return [...entryBySystemId.values()]
    },
    clear() {
      entryBySystemId.clear()
    },
  }
}
