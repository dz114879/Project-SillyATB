import type { BattleEvent, Command } from '../../domain/battle/types'
import { cloneValue } from '../runtime/runtimeFactory'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

export interface FlushPendingCommandsOptions {
  pendingCommands: Command[]
  createEvent: CreateEvent
  enqueueBatch: (events: BattleEvent[]) => void
}

export function parseCommandSource(rawSource: unknown): Command['source'] {
  return rawSource === 'ai' ? 'ai' : 'player'
}

export function parseIssuedAtTick(rawTick: unknown, fallbackTick: number): number {
  if (typeof rawTick === 'number' && Number.isFinite(rawTick)) {
    return Math.max(0, Math.floor(rawTick))
  }

  return fallbackTick
}

export function hasPendingCommandForCaster(pendingCommands: Command[], casterId: number): boolean {
  return pendingCommands.some((command) => command.casterId === casterId)
}

export function upsertPendingCommand(
  pendingCommands: Command[],
  command: Command,
): { replaced: boolean; previous?: Command } {
  const index = pendingCommands.findIndex((pendingCommand) => pendingCommand.casterId === command.casterId)
  const nextCommand = cloneValue(command)

  if (index < 0) {
    pendingCommands.push(nextCommand)

    return {
      replaced: false,
    }
  }

  const previous = pendingCommands[index]
  pendingCommands[index] = nextCommand

  return {
    replaced: true,
    previous,
  }
}

export function flushPendingCommandsToEventQueue(options: FlushPendingCommandsOptions): void {
  if (options.pendingCommands.length === 0) {
    return
  }

  const commandEvents: BattleEvent[] = []

  while (options.pendingCommands.length > 0) {
    const command = options.pendingCommands.shift()

    if (!command) {
      continue
    }

    commandEvents.push(
      options.createEvent('SkillCastStart', command.casterId, command.targetIds, command.skillId, {
        source: command.source,
        issuedAtTick: command.issuedAtTick,
      }),
    )
  }

  options.enqueueBatch(commandEvents)
}
