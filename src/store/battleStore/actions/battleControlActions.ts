import { clampTimeScale } from '@/domain/battle/tickTiming'
import type {
  BattleLogMeta,
  Command,
  IssueCommandPayload,
} from '@/domain/battle/types'

import { isBattleRunning } from '../guards'
import type {
  BattleControlActions,
  BattleStoreContext,
} from '../types'

export function createBattleControlActions(context: BattleStoreContext): BattleControlActions {
  function setTimeScale(nextTimeScale: number): void {
    const clamped = clampTimeScale(nextTimeScale)

    context.timeScale.value = clamped
    context.engine.value?.setTimeScale(clamped)
  }

  function startBattle(): void {
    if (!context.engine.value) {
      return
    }

    context.engine.value.start()
    context.isPaused.value = false
  }

  function stopBattle(): void {
    if (!context.engine.value) {
      return
    }

    context.engine.value.stop()
    context.isPaused.value = false
  }

  function restartBattle(): void {
    if (!context.engine.value) {
      return
    }

    context.engine.value.stop()
    context.engine.value.start()
    context.isPaused.value = false
  }

  function pauseBattle(): void {
    if (!context.engine.value || !isBattleRunning(context.phase.value) || context.isPaused.value) {
      return
    }

    context.engine.value.pause()
    context.isPaused.value = true
  }

  function resumeBattle(): void {
    if (!context.engine.value || !isBattleRunning(context.phase.value) || !context.isPaused.value) {
      return
    }

    context.engine.value.resume()
    context.isPaused.value = false
  }

  function stepBattle(): void {
    if (!context.engine.value || !isBattleRunning(context.phase.value) || !context.isPaused.value) {
      return
    }

    context.engine.value.step()
  }

  function issueCommand(payload: IssueCommandPayload): void {
    if (!context.engine.value || !isBattleRunning(context.phase.value) || context.isPaused.value) {
      return
    }

    const command: Command = {
      casterId: payload.casterId,
      skillId: payload.skillId,
      targetIds: payload.targetIds,
      issuedAtTick: context.runtimeSnapshot.value?.currentTick ?? 0,
      source: payload.source ?? 'player',
    }

    context.engine.value.issueCommand(command)
  }

  function appendSystemLog(message: string, meta?: BattleLogMeta): void {
    if (!context.engine.value || !isBattleRunning(context.phase.value)) {
      return
    }

    const normalizedMessage = message.trim()

    if (!normalizedMessage) {
      return
    }

    context.engine.value.appendSystemLog(normalizedMessage, meta)
  }

  function setParticipantTargetRange(participantId: number, nextRange: number): void {
    if (!context.engine.value) {
      return
    }

    context.engine.value.setParticipantTargetRange(participantId, nextRange)
  }

  return {
    setTimeScale,
    startBattle,
    stopBattle,
    restartBattle,
    pauseBattle,
    resumeBattle,
    stepBattle,
    issueCommand,
    appendSystemLog,
    setParticipantTargetRange,
  }
}
