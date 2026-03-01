import type {
  BattleLogMeta,
  Character,
  DebugEditParticipantStatusPayload,
  DebugEditParticipantStatusResult,
  DebugQueryParticipantStatusesResult,
  DebugStatusEditorEntry,
  FieldState,
  StatusEffect,
} from '@/domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'

import {
  type StatusDecayReason,
  getStatusEffectStackCount,
  recomputeParticipantsComputedStats,
  removeStatusEffectById,
  type StatusDecayEntry,
} from '../systems/statusSystem'
import { DEBUG_STATUS_EDITOR_LOG_META } from '../logMeta'

interface CreateDebugStatusEditorRuntimeOptions {
  getParticipants: () => Character[]
  getParticipantById: (participantId: number) => Character | null
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  handleExpiredStatuses: (expiredEntries: StatusDecayEntry[], reasonText: string) => void
  getFieldState?: () => FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface DebugStatusEditorRuntime {
  queryParticipantStatuses: (participantId: number) => DebugQueryParticipantStatusesResult
  editParticipantStatus: (payload: DebugEditParticipantStatusPayload) => DebugEditParticipantStatusResult
}

function resolveStatusMaxStacks(statusEffect: StatusEffect): number {
  const maxStacks = statusEffect.stacking?.maxStacks

  if (typeof maxStacks !== 'number' || !Number.isFinite(maxStacks)) {
    return 1
  }

  return Math.max(1, Math.floor(maxStacks))
}

function toEditorEntry(statusEffect: StatusEffect): DebugStatusEditorEntry {
  const maxStacks = resolveStatusMaxStacks(statusEffect)

  return {
    statusEffectId: statusEffect.id,
    statusEffectName: statusEffect.name,
    durationType: statusEffect.durationType,
    duration: Math.max(0, Math.floor(statusEffect.duration)),
    stacks: Math.min(maxStacks, Math.max(1, getStatusEffectStackCount(statusEffect))),
    maxStacks,
    visible: statusEffect.visible,
    sourceCharacterId: statusEffect.sourceCharacterId,
    tags: [...statusEffect.tags],
  }
}

function normalizeDuration(rawValue: number): number | null {
  if (!Number.isFinite(rawValue)) {
    return null
  }

  const floored = Math.floor(rawValue)

  if (floored < 0) {
    return null
  }

  return Math.min(9999, floored)
}

function mapDurationTypeToDecayReason(durationType: StatusEffect['durationType']): StatusDecayReason {
  if (durationType === 'action') {
    return 'action'
  }

  if (durationType === 'enemyAction') {
    return 'enemyAction'
  }

  return 'tick'
}

export function createDebugStatusEditorRuntime(options: CreateDebugStatusEditorRuntimeOptions): DebugStatusEditorRuntime {
  const appendEditorLog = (message: string): void => {
    options.appendSystemLog(message, DEBUG_STATUS_EDITOR_LOG_META)
  }

  const queryParticipantStatuses = (participantId: number): DebugQueryParticipantStatusesResult => {
    const participant = options.getParticipantById(participantId)

    if (!participant) {
      return {
        success: false,
        participantId,
        reason: 'invalid_participant',
        statuses: [],
      }
    }

    const statuses = participant.statusEffects
      .map((statusEffect) => toEditorEntry(statusEffect))
      .sort((left, right) => left.statusEffectId.localeCompare(right.statusEffectId))

    return {
      success: true,
      participantId,
      participantName: participant.name,
      participantRole: participant.role,
      statuses,
    }
  }

  const editParticipantStatus = (payload: DebugEditParticipantStatusPayload): DebugEditParticipantStatusResult => {
    const participant = options.getParticipantById(payload.participantId)

    if (!participant) {
      appendEditorLog(`状态编辑失败：未找到角色 ${payload.participantId}。`)
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_participant',
      }
    }

    const normalizedDuration = normalizeDuration(payload.duration)

    if (normalizedDuration === null) {
      appendEditorLog(`状态编辑失败：${participant.name} 的状态 ${payload.statusEffectId} duration 非法。`)
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_duration',
        participantName: participant.name,
        participantRole: participant.role,
      }
    }

    const statusIndex = participant.statusEffects.findIndex((statusEffect) => statusEffect.id === payload.statusEffectId)

    if (statusIndex < 0) {
      appendEditorLog(`状态编辑失败：${participant.name} 上不存在状态 ${payload.statusEffectId}。`)
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'status_not_found',
        participantName: participant.name,
        participantRole: participant.role,
      }
    }

    const currentStatus = participant.statusEffects[statusIndex]

    if (normalizedDuration === 0) {
      const removedStatus = removeStatusEffectById(participant, payload.statusEffectId)

      if (!removedStatus) {
        appendEditorLog(`状态编辑失败：${participant.name} 的状态 ${payload.statusEffectId} 结束失败。`)
        return {
          success: false,
          participantId: payload.participantId,
          statusEffectId: payload.statusEffectId,
          reason: 'apply_failed',
          participantName: participant.name,
          participantRole: participant.role,
        }
      }

      options.handleExpiredStatuses(
        [
          {
            participant,
            statusEffect: removedStatus,
            reason: mapDurationTypeToDecayReason(removedStatus.durationType),
          },
        ],
        '调试工具手动结束',
      )
      recomputeParticipantsComputedStats(
        options.getParticipants(),
        options.getFieldState?.() ?? null,
        options.getSettingValue,
      )
      appendEditorLog(`状态编辑：${participant.name} 的状态 ${removedStatus.name} 已被立即结束。`)

      return {
        success: true,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        participantName: participant.name,
        participantRole: participant.role,
        statusEffectName: removedStatus.name,
        finalDuration: 0,
        finalStacks: 0,
        ended: true,
      }
    }

    const maxStacks = resolveStatusMaxStacks(currentStatus)
    const requestedStacks = payload.stacks ?? getStatusEffectStackCount(currentStatus)

    if (!Number.isFinite(requestedStacks)) {
      appendEditorLog(`状态编辑失败：${participant.name} 的状态 ${currentStatus.name} stacks 非法。`)
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_stacks',
        participantName: participant.name,
        participantRole: participant.role,
      }
    }

    const normalizedStacks = Math.floor(requestedStacks)

    if (normalizedStacks < 1 || normalizedStacks > maxStacks) {
      appendEditorLog(
        `状态编辑失败：${participant.name} 的状态 ${currentStatus.name} stacks=${normalizedStacks} 超出允许范围 1~${maxStacks}。`,
      )
      return {
        success: false,
        participantId: payload.participantId,
        statusEffectId: payload.statusEffectId,
        reason: 'invalid_stacks',
        participantName: participant.name,
        participantRole: participant.role,
      }
    }

    currentStatus.duration = normalizedDuration
    currentStatus.stacks = normalizedStacks
    currentStatus.initialDuration = normalizedDuration
    currentStatus.periodicTickCounter = Math.max(0, Math.floor(currentStatus.periodicTickCounter ?? 0))

    recomputeParticipantsComputedStats(
      options.getParticipants(),
      options.getFieldState?.() ?? null,
      options.getSettingValue,
    )
    appendEditorLog(
      `状态编辑成功：${participant.name} 的状态 ${currentStatus.name} 已更新为 duration=${normalizedDuration}, stacks=${normalizedStacks}。`,
    )

    return {
      success: true,
      participantId: payload.participantId,
      statusEffectId: payload.statusEffectId,
      participantName: participant.name,
      participantRole: participant.role,
      statusEffectName: currentStatus.name,
      finalDuration: normalizedDuration,
      finalStacks: normalizedStacks,
      ended: false,
    }
  }

  return {
    queryParticipantStatuses,
    editParticipantStatus,
  }
}
