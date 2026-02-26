import type {
  BattleState,
} from '../../domain/battle/types'
import { resolveBattleOutcome } from '../systems/battleResultSystem'
import type { TickScheduler } from '../tickScheduler'

interface CreateEngineLifecycleControllerOptions {
  getState: () => BattleState
  resetRuntime: () => void
  scheduler: TickScheduler
  appendSystemLog: (message: string) => void
  emitSnapshot: () => void
  runBattleStep: () => void
  runEntryAutoCastStartup: (resolveBattleResult: () => void) => void
  runInitialEnemyDistanceSync: () => void
}

export interface EngineLifecycleController {
  start: () => void
  stop: () => void
  pause: () => void
  resume: () => void
  step: () => void
}

export function createEngineLifecycleController(options: CreateEngineLifecycleControllerOptions): EngineLifecycleController {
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
      return
    }

    if (outcome.winner) {
      state.winnerId = outcome.winner.id
      state.battleConclusion = 'victory'
      state.battleConclusionActorId = outcome.winner.id
      options.appendSystemLog(`战斗结束：${outcome.winner.name} 获胜。`)
      return
    }

    state.winnerId = null
    state.battleConclusion = 'draw'
    state.battleConclusionActorId = null
    options.appendSystemLog('战斗结束：未能判定胜者。')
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
