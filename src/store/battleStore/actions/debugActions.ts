import type {
  DebugApplyStatusPayload,
  DebugApplyStatusResult,
  DebugEditParticipantStatusPayload,
  DebugEditParticipantStatusResult,
  DebugModifyParticipantStatsPayload,
  DebugModifyParticipantStatsResult,
  DebugQueryParticipantStatusesResult,
} from '@/domain/battle/types'

import {
  normalizeApplyDuration,
  normalizeApplyStacks,
  normalizeDebugStatUpdates,
  normalizeEditDuration,
  normalizeEditStacks,
} from '../debugPayload'
import {
  isBattleRunning,
  isEngineReady,
  normalizeParticipantId,
} from '../guards'
import type {
  BattleStoreContext,
  DebugActions,
} from '../types'

export function createDebugActions(context: BattleStoreContext): DebugActions {
  function applyDebugStatus(payload: DebugApplyStatusPayload): DebugApplyStatusResult {
    const participantId = normalizeParticipantId(payload.participantId)

    if (participantId === null) {
      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId: payload.participantId,
        reason: 'invalid_participant',
      }
    }

    if (!isEngineReady(context.engine.value)) {
      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId,
        reason: 'engine_unavailable',
      }
    }

    if (!isBattleRunning(context.phase.value)) {
      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId,
        reason: 'battle_not_running',
      }
    }

    const normalizedDuration = normalizeApplyDuration(payload.duration)

    if (normalizedDuration === null) {
      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId,
        reason: 'invalid_duration',
      }
    }

    const normalizedStacks = normalizeApplyStacks(payload.stacks)

    if (normalizedStacks === null) {
      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId,
        reason: 'invalid_stacks',
      }
    }

    return context.engine.value.applyDebugStatus({
      ...payload,
      participantId,
      duration: normalizedDuration,
      stacks: normalizedStacks,
    })
  }

  function queryDebugParticipantStatuses(participantId: number): DebugQueryParticipantStatusesResult {
    const normalizedParticipantId = normalizeParticipantId(participantId)

    if (normalizedParticipantId === null) {
      return {
        success: false,
        participantId,
        reason: 'invalid_participant',
        statuses: [],
      }
    }

    if (!isEngineReady(context.engine.value)) {
      return {
        success: false,
        participantId: normalizedParticipantId,
        reason: 'engine_unavailable',
        statuses: [],
      }
    }

    if (!isBattleRunning(context.phase.value)) {
      return {
        success: false,
        participantId: normalizedParticipantId,
        reason: 'battle_not_running',
        statuses: [],
      }
    }

    return context.engine.value.queryDebugParticipantStatuses(normalizedParticipantId)
  }

  function editDebugParticipantStatus(payload: DebugEditParticipantStatusPayload): DebugEditParticipantStatusResult {
    const participantId = normalizeParticipantId(payload.participantId)

    if (participantId === null) {
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_participant',
      }
    }

    if (!isEngineReady(context.engine.value)) {
      return {
        success: false,
        participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'engine_unavailable',
      }
    }

    if (!isBattleRunning(context.phase.value)) {
      return {
        success: false,
        participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'battle_not_running',
      }
    }

    const normalizedDuration = normalizeEditDuration(payload.duration)

    if (normalizedDuration === null) {
      return {
        success: false,
        participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_duration',
      }
    }

    const normalizedStacks = normalizeEditStacks(payload.stacks)

    if (normalizedStacks === null) {
      return {
        success: false,
        participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_stacks',
      }
    }

    return context.engine.value.editDebugParticipantStatus({
      ...payload,
      participantId,
      duration: normalizedDuration,
      stacks: normalizedStacks,
    })
  }

  function modifyDebugParticipantStats(payload: DebugModifyParticipantStatsPayload): DebugModifyParticipantStatsResult {
    const participantId = normalizeParticipantId(payload.participantId)

    if (participantId === null) {
      return {
        success: false,
        participantId: payload.participantId,
        reason: 'invalid_participant',
        applied: [],
      }
    }

    if (!isEngineReady(context.engine.value)) {
      return {
        success: false,
        participantId,
        reason: 'engine_unavailable',
        applied: [],
      }
    }

    if (!isBattleRunning(context.phase.value)) {
      return {
        success: false,
        participantId,
        reason: 'battle_not_running',
        applied: [],
      }
    }

    const normalizedUpdatesResult = normalizeDebugStatUpdates(payload.updates)

    if (!normalizedUpdatesResult.ok) {
      return {
        success: false,
        participantId,
        reason: normalizedUpdatesResult.reason,
        applied: [],
      }
    }

    return context.engine.value.modifyDebugParticipantStats({
      participantId,
      updates: normalizedUpdatesResult.updates,
    })
  }

  return {
    applyDebugStatus,
    queryDebugParticipantStatuses,
    editDebugParticipantStatus,
    modifyDebugParticipantStats,
  }
}
