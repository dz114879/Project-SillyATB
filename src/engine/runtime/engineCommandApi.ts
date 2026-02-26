import { clampTimeScale } from '../../domain/battle/tickTiming'
import type {
  BattleLogMeta,
  BattleState,
  Character,
  Command,
  DebugApplyStatusPayload,
  DebugEditParticipantStatusPayload,
  DebugEditParticipantStatusResult,
  DebugModifyParticipantStatsPayload,
  DebugModifyParticipantStatsResult,
  DebugApplyStatusResult,
  DebugQueryParticipantStatusesResult,
} from '../../domain/battle/types'
import {
  DEBUG_STAT_MODIFIER_LOG_META,
  DEBUG_STATUS_APPLIER_LOG_META,
  DEBUG_STATUS_EDITOR_LOG_META,
} from '../logMeta'
import { normalizeTargetRange } from '../systems/targetRangeUtils'
import { upsertPendingCommand } from '../systems/commandBuffer'
import type { DebugStatModifierRuntime } from './debugStatModifierRuntime'
import type { DebugStatusEditorRuntime } from './debugStatusEditorRuntime'
import type { DebugStatusRuntime } from './debugStatusRuntime'

interface CreateEngineCommandApiOptions {
  getState: () => BattleState
  emitSnapshot: () => void
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  getParticipantById: (participantId: number) => Character | null
  debugStatusRuntime: DebugStatusRuntime
  debugStatusEditorRuntime: DebugStatusEditorRuntime
  debugStatModifierRuntime: DebugStatModifierRuntime
}

export interface EngineCommandApi {
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  issueCommand: (command: Command) => void
  applyDebugStatus: (payload: DebugApplyStatusPayload) => DebugApplyStatusResult
  setTimeScale: (timeScale: number) => void
  queryDebugParticipantStatuses: (participantId: number) => DebugQueryParticipantStatusesResult
  editDebugParticipantStatus: (payload: DebugEditParticipantStatusPayload) => DebugEditParticipantStatusResult
  modifyDebugParticipantStats: (payload: DebugModifyParticipantStatsPayload) => DebugModifyParticipantStatsResult
  setParticipantTargetRange: (participantId: number, nextRange: number) => void
}

export function createEngineCommandApi(options: CreateEngineCommandApiOptions): EngineCommandApi {
  return {
    appendSystemLog(message, meta) {
      options.appendSystemLog(message, meta)
      options.emitSnapshot()
    },
    issueCommand(command) {
      const state = options.getState()

      if (state.phase !== 'running') {
        return
      }

      const result = upsertPendingCommand(state.pendingCommands, command)

      if (result.replaced) {
        options.appendSystemLog(`更新指令：caster=${command.casterId} skill=${result.previous?.skillId ?? 'unknown'} -> ${command.skillId}`)
        return
      }

      options.appendSystemLog(`收到指令：caster=${command.casterId} skill=${command.skillId}`)
    },
    applyDebugStatus(payload) {
      const state = options.getState()

      if (state.phase !== 'running') {
        const result: DebugApplyStatusResult = {
          success: false,
          statusEffectId: payload.statusEffectId,
          reason: 'battle_not_running',
          participantId: payload.participantId,
        }

        options.appendSystemLog('调试状态施加失败：战斗未处于 running 阶段。', DEBUG_STATUS_APPLIER_LOG_META)
        options.emitSnapshot()
        return result
      }

      const result = options.debugStatusRuntime.applyDebugStatus(payload)

      options.emitSnapshot()

      return result
    },
    queryDebugParticipantStatuses(participantId) {
      const state = options.getState()

      if (state.phase !== 'running') {
        const result: DebugQueryParticipantStatusesResult = {
          success: false,
          participantId,
          reason: 'battle_not_running',
          statuses: [],
        }

        options.appendSystemLog('调试状态编辑查询失败：战斗未处于 running 阶段。', DEBUG_STATUS_EDITOR_LOG_META)
        options.emitSnapshot()
        return result
      }

      return options.debugStatusEditorRuntime.queryParticipantStatuses(participantId)
    },
    editDebugParticipantStatus(payload) {
      const state = options.getState()

      if (state.phase !== 'running') {
        const result: DebugEditParticipantStatusResult = {
          success: false,
          participantId: payload.participantId,
          statusEffectId: payload.statusEffectId,
          reason: 'battle_not_running',
        }

        options.appendSystemLog('调试状态编辑失败：战斗未处于 running 阶段。', DEBUG_STATUS_EDITOR_LOG_META)
        options.emitSnapshot()
        return result
      }

      const result = options.debugStatusEditorRuntime.editParticipantStatus(payload)

      options.emitSnapshot()

      return result
    },
    modifyDebugParticipantStats(payload) {
      const state = options.getState()

      if (state.phase !== 'running') {
        const result: DebugModifyParticipantStatsResult = {
          success: false,
          participantId: payload.participantId,
          reason: 'battle_not_running',
          applied: [],
        }

        options.appendSystemLog('调试数值修改失败：战斗未处于 running 阶段。', DEBUG_STAT_MODIFIER_LOG_META)
        options.emitSnapshot()
        return result
      }

      const result = options.debugStatModifierRuntime.modifyParticipantStats(payload)

      options.emitSnapshot()

      return result
    },
    setTimeScale(timeScale) {
      const state = options.getState()
      state.timeScale = clampTimeScale(timeScale)
      options.emitSnapshot()
    },
    setParticipantTargetRange(participantId, nextRange) {
      const participant = options.getParticipantById(participantId)

      if (!participant) {
        return
      }

      const normalizedTargetRange = normalizeTargetRange(nextRange)

      if (normalizedTargetRange === null) {
        return
      }

      if (participant.targetRange === normalizedTargetRange) {
        return
      }

      participant.targetRange = normalizedTargetRange
      options.emitSnapshot()
    },
  }
}
