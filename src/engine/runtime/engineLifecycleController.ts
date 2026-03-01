import type {
  BattleEvent,
  BattleState,
} from '../../domain/battle/types'
import type { BattleHookName } from '../hooks/hookBus'
import { resolveBattleOutcome } from '../systems/battleResultSystem'
import type { TickScheduler } from '../tickScheduler'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

interface CreateEngineLifecycleControllerOptions {
  getState: () => BattleState
  resetRuntime: () => void
  scheduler: TickScheduler
  appendSystemLog: (message: string) => void
  emitSnapshot: () => void
  runBattleStep: () => void
  runEntryAutoCastStartup: (resolveBattleResult: () => void) => void
  runInitialEnemyDistanceSync: () => void
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
  createEvent: CreateEvent
}

export interface EngineLifecycleController {
  start: () => void
  stop: () => void
  pause: () => void
  resume: () => void
  step: () => void
}

export function createEngineLifecycleController(options: CreateEngineLifecycleControllerOptions): EngineLifecycleController {
  let battleEndHookEmitted = false

  const resolveLifecycleActorId = (state: BattleState): number => {
    return state.participants[0]?.id ?? -1
  }

  const emitLifecycleHook = (
    hookName: BattleHookName,
    eventType: BattleEvent['type'],
    metadata?: Record<string, unknown>,
  ) => {
    const state = options.getState()
    const event = options.createEvent(
      eventType,
      resolveLifecycleActorId(state),
      state.participants.map((participant) => participant.id),
      undefined,
      metadata,
    )

    options.emitHook(hookName, event, metadata)
  }

  const emitBattleEndHookOnce = (reason: string) => {
    if (battleEndHookEmitted) {
      return
    }

    battleEndHookEmitted = true

    const state = options.getState()

    emitLifecycleHook('onBattleEnd', 'BattleEnd', {
      reason,
      battleConclusion: state.battleConclusion,
      winnerId: state.winnerId,
      battleConclusionActorId: state.battleConclusionActorId,
    })
  }

  const resolveBattleResult = () => {
    const state = options.getState()

    if (state.phase !== 'running') {
      return
    }

    if (state.battleConclusion === 'escape') {
      options.scheduler.stop()
      state.phase = 'ended'
      state.winnerId = null
      options.appendSystemLog('战斗结束：脱离成功，按特殊结局收场。')
      emitBattleEndHookOnce('escape')
      return
    }

    const outcome = resolveBattleOutcome(state.participants)

    if (!outcome.ended) {
      return
    }

    options.scheduler.stop()
    state.phase = 'ended'

    if (outcome.isDraw) {
      state.winnerId = null
      state.battleConclusion = 'draw'
      state.battleConclusionActorId = null
      options.appendSystemLog('战斗结束：双方同时退场，平局。')
      emitBattleEndHookOnce('draw')
      return
    }

    if (outcome.winner) {
      state.winnerId = outcome.winner.id
      state.battleConclusion = 'victory'
      state.battleConclusionActorId = outcome.winner.id
      options.appendSystemLog(`战斗结束：${outcome.winner.name} 获胜。`)
      emitBattleEndHookOnce('victory')
      return
    }

    state.winnerId = null
    state.battleConclusion = 'draw'
    state.battleConclusionActorId = null
    options.appendSystemLog('战斗结束：未能判定胜者。')
    emitBattleEndHookOnce('draw')
  }

  return {
    start() {
      const state = options.getState()

      if (options.scheduler.isRunning()) {
        return
      }

      if (state.phase === 'ended') {
        options.resetRuntime()
      }

      const nextState = options.getState()
      nextState.phase = 'running'
      nextState.winnerId = null
      nextState.battleConclusion = 'none'
      nextState.battleConclusionActorId = null
      options.appendSystemLog('战斗开始。')
      battleEndHookEmitted = false

      emitLifecycleHook('onBattleStart', 'BattleStart', {
        battleConclusion: nextState.battleConclusion,
        winnerId: nextState.winnerId,
      })

      options.runEntryAutoCastStartup(resolveBattleResult)

      if (nextState.phase !== 'running') {
        options.emitSnapshot()
        return
      }

      options.runInitialEnemyDistanceSync()
      options.scheduler.start()
      options.emitSnapshot()
    },
    stop() {
      const state = options.getState()

      if (state.phase === 'idle') {
        return
      }

      options.scheduler.stop()
      state.phase = 'ended'
      state.winnerId = null
      state.battleConclusion = 'stopped'
      state.battleConclusionActorId = null

      options.appendSystemLog('战斗停止。')
      emitBattleEndHookOnce('stopped')
      options.emitSnapshot()
    },
    pause() {
      const state = options.getState()

      if (state.phase !== 'running' || !options.scheduler.isRunning()) {
        return
      }

      options.scheduler.stop()
      options.appendSystemLog('战斗已暂停。')
      options.emitSnapshot()
    },
    resume() {
      const state = options.getState()

      if (state.phase !== 'running' || options.scheduler.isRunning()) {
        return
      }

      options.scheduler.start()
      options.appendSystemLog('战斗继续。')
      options.emitSnapshot()
    },
    step() {
      const state = options.getState()

      if (state.phase !== 'running') {
        return
      }

      options.runBattleStep()
      resolveBattleResult()
      options.emitSnapshot()
    },
  }
}
