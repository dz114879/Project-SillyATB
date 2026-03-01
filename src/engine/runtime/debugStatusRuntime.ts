import type {
  BattleLogMeta,
  Character,
  DebugApplyStatusPayload,
  DebugApplyStatusResult,
  FieldState,
} from '@/domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import { getStatusEffectById } from '@/data/registry'

import { DEBUG_STATUS_APPLIER_LOG_META } from '../logMeta'
import {
  applyStatusEffectExact,
  recomputeParticipantsComputedStats,
} from '../systems/statusSystem'

interface CreateDebugStatusRuntimeOptions {
  getParticipants: () => Character[]
  getParticipantById: (participantId: number) => Character | null
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  getFieldState?: () => FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}
export interface DebugStatusRuntime {
  applyDebugStatus: (payload: DebugApplyStatusPayload) => DebugApplyStatusResult
}

export function createDebugStatusRuntime(options: CreateDebugStatusRuntimeOptions): DebugStatusRuntime {
  const appendDebugStatusApplierLog = (message: string): void => {
    options.appendSystemLog(message, DEBUG_STATUS_APPLIER_LOG_META)
  }

  const applyDebugStatus = (payload: DebugApplyStatusPayload): DebugApplyStatusResult => {
    const fail = (
      reason: DebugApplyStatusResult['reason'],
      message: string,
      targetName?: string,
    ): DebugApplyStatusResult => {
      appendDebugStatusApplierLog(message)

      return {
        success: false,
        statusEffectId: payload.statusEffectId,
        participantId: payload.participantId,
        reason,
        participantName: targetName,
      }
    }

    const statusTemplate = getStatusEffectById(payload.statusEffectId)

    if (!statusTemplate) {
      return fail('invalid_status_effect', `调试状态施加失败：未找到状态模板 ${payload.statusEffectId}。`)
    }

    const participant = options.getParticipantById(payload.participantId)

    if (!participant) {
      return fail('invalid_participant', `调试状态施加失败：未找到角色 ${payload.participantId}。`)
    }

    const applyResult = applyStatusEffectExact({
      target: participant,
      statusEffect: statusTemplate,
      sourceCharacterId: participant.id,
      duration: payload.duration,
      stacks: payload.stacks,
      respectImmunity: true,
      fieldState: options.getFieldState?.() ?? null,
      getSettingValue: options.getSettingValue,
    })

    if (applyResult.immune) {
      return fail(
        'immune',
        applyResult.immunityReason
          ?? `调试状态施加失败：${participant.name} 对状态 ${statusTemplate.name} 免疫。`,
        participant.name,
      )
    }

    if (!applyResult.applied || !applyResult.statusEffect) {
      return fail('apply_failed', `调试状态施加失败：${statusTemplate.name} 未成功写入 ${participant.name}。`, participant.name)
    }

    recomputeParticipantsComputedStats(
      options.getParticipants(),
      options.getFieldState?.() ?? null,
      options.getSettingValue,
    )
    appendDebugStatusApplierLog(
      `调试状态施加成功：目标=${participant.name}(${participant.role}) 状态=${applyResult.statusEffect.id} duration=${applyResult.finalDuration ?? applyResult.statusEffect.duration} stacks=${applyResult.finalStacks ?? applyResult.statusEffect.stacks ?? 1}。`,
    )

    return {
      success: true,
      statusEffectId: applyResult.statusEffect.id,
      statusEffectName: applyResult.statusEffect.name,
      participantId: participant.id,
      participantName: participant.name,
      participantRole: participant.role,
      durationType: applyResult.statusEffect.durationType,
      finalDuration: applyResult.finalDuration ?? applyResult.statusEffect.duration,
      finalStacks: applyResult.finalStacks ?? applyResult.statusEffect.stacks ?? 1,
    }
  }

  return {
    applyDebugStatus,
  }
}
