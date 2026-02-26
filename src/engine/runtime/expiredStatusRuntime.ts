import type {
  BattleEvent,
  BattleLogMeta,
} from '../../domain/battle/types'
import type { EventQueue } from '../eventQueue'
import { createHiddenStatusLogMeta } from '../logMeta'
import type { BattleHookName } from '../hooks/hookBus'
import {
  applyStatusOnExpireTrigger,
  type StatusDecayEntry,
} from '../systems/statusSystem'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

interface CreateExpiredStatusRuntimeOptions {
  eventQueue: EventQueue
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  createEvent: CreateEvent
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  syncEventQueueSnapshot: () => void
}

export interface ExpiredStatusRuntime {
  handleExpiredStatuses: (
    expiredEntries: StatusDecayEntry[],
    reasonText: string,
    sourceEvent?: BattleEvent,
  ) => void
}

export function createExpiredStatusRuntime(options: CreateExpiredStatusRuntimeOptions): ExpiredStatusRuntime {
  const handleExpiredStatuses = (
    expiredEntries: StatusDecayEntry[],
    reasonText: string,
    sourceEvent?: BattleEvent,
  ) => {
    if (expiredEntries.length === 0) {
      return
    }

    for (const entry of expiredEntries) {
      options.appendSystemLog(
        `${entry.participant.name} 的状态 ${entry.statusEffect.name} 已结束（${reasonText}）。`,
        createHiddenStatusLogMeta(entry.statusEffect),
      )

      applyStatusOnExpireTrigger({
        participant: entry.participant,
        statusEffect: entry.statusEffect,
        reason: entry.reason,
        appendSystemLog: options.appendSystemLog,
        hasQueuedDefeatForTarget: options.hasQueuedDefeatForTarget,
        enqueueDefeatEvent: ({ participant, statusEffect, reason }) => {
          options.eventQueue.enqueue(
            options.createEvent('Defeat', statusEffect.sourceCharacterId, [participant.id], undefined, {
              trigger: 'status_on_expire',
              statusEffectId: statusEffect.id,
              reason,
            }),
          )
        },
      })

      const hookEvent =
        sourceEvent
        ?? options.createEvent('SkillEffectApply', entry.participant.id, [entry.participant.id], undefined, {
          trigger: 'status_expire',
          reason: entry.reason,
          statusEffectId: entry.statusEffect.id,
        })

      options.emitHook('onStatusExpired', hookEvent, {
        targetId: entry.participant.id,
        statusEffectId: entry.statusEffect.id,
        statusName: entry.statusEffect.name,
        reason: entry.reason,
      })
    }

    options.syncEventQueueSnapshot()
  }

  return {
    handleExpiredStatuses,
  }
}
