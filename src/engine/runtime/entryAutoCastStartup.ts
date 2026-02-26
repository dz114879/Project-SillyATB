import type {
  BattleEvent,
  BattleLogMeta,
  Character,
} from '../../domain/battle/types'
import {
  enqueueEntryAutoCastEvents,
  type EntryAutoCastSystemResult,
} from '../systems/entryAutoCastSystem'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

interface RunEntryAutoCastStartupOptions {
  participants: Character[]
  createEvent: CreateEvent
  enqueueEvent: (event: BattleEvent) => void
  processEventQueue: () => void
  syncEventQueueSnapshot: () => void
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  resolveBattleResult: () => void
  random: () => number
}

export function runEntryAutoCastStartup(options: RunEntryAutoCastStartupOptions): EntryAutoCastSystemResult {
  const enqueueResult = enqueueEntryAutoCastEvents({
    participants: options.participants,
    createEvent: options.createEvent,
    enqueueEvent: options.enqueueEvent,
    appendSystemLog: options.appendSystemLog,
    random: options.random,
  })

  if (enqueueResult.queuedEventCount > 0) {
    options.processEventQueue()
    options.resolveBattleResult()
  }

  options.syncEventQueueSnapshot()

  return enqueueResult
}
