import type { BattleEvent } from '../domain/battle/types'

export type EventHandler = (event: BattleEvent) => void

export interface EventQueue {
  enqueue(event: BattleEvent): void
  enqueueBatch(events: BattleEvent[]): void
  dequeue(): BattleEvent | undefined
  drain(handler: EventHandler): void
  clear(): void
  size(): number
  snapshot(): BattleEvent[]
}

export function createEventQueue(initialEvents: BattleEvent[] = []): EventQueue {
  const queue: BattleEvent[] = [...initialEvents]

  return {
    enqueue(event: BattleEvent) {
      queue.push(event)
    },
    enqueueBatch(events: BattleEvent[]) {
      if (events.length === 0) {
        return
      }

      queue.push(...events)
    },
    dequeue() {
      return queue.shift()
    },
    drain(handler: EventHandler) {
      while (queue.length > 0) {
        const event = queue.shift()

        if (!event) {
          continue
        }

        handler(event)
      }
    },
    clear() {
      queue.length = 0
    },
    size() {
      return queue.length
    },
    snapshot() {
      return [...queue]
    },
  }
}