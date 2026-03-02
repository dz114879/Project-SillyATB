import { BATTLE_LOG_CAPACITY } from '../../domain/battle/constants'
import { CombatRole } from '../../domain/battle/enums'
import type {
  BattleEvent,
  BattleConclusion,
  BattleLogMeta,
  BattleRuntimeSnapshot,
  BattleState,
  Character,
  FieldState,
  SetFieldStateResult,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EventQueue } from '../eventQueue'
import {
  cloneValue,
  createInitialState,
} from './runtimeFactory'
import { recomputeParticipantsComputedStats } from '../systems/statusSystem'

export type EngineSnapshotListener = (snapshot: BattleRuntimeSnapshot) => void

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

export interface EngineStateRuntime {
  getState: () => BattleState
  setState: (nextState: BattleState) => void
  setBattleConclusion: (conclusion: BattleConclusion, actorId?: number | null) => void
  getBattleConclusion: () => BattleConclusion
  getBattleConclusionActorId: () => number | null
  createEvent: CreateEvent
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  syncEventQueueSnapshot: () => void
  getFieldState: () => FieldState | null
  setFieldState: (nextFieldState: FieldState) => SetFieldStateResult
  clearFieldState: (reason?: string) => FieldState | null
  toSnapshot: () => BattleRuntimeSnapshot
  emitSnapshot: () => void
  subscribe: (listener: EngineSnapshotListener) => () => void
  resetRuntime: (resetHooks?: Array<() => void>) => void
  getParticipantById: (participantId: number) => Character | null
  getFirstAliveParticipantByRole: (role: CombatRole) => Character | null
}

interface CreateEngineStateRuntimeOptions {
  initialParticipants: Character[]
  initialTimeScale: number
  eventQueue: EventQueue
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export function createEngineStateRuntime(options: CreateEngineStateRuntimeOptions): EngineStateRuntime {
  let state = createInitialState(cloneValue(options.initialParticipants), options.initialTimeScale)
  recomputeParticipantsComputedStats(state.participants, state.fieldState, options.getSettingValue)

  let eventSequence = 0

  const listeners = new Set<EngineSnapshotListener>()

  const getState = () => state

  const setState = (nextState: BattleState) => {
    state = nextState
  }

  const setBattleConclusion = (conclusion: BattleConclusion, actorId: number | null = null) => {
    state.battleConclusion = conclusion
    state.battleConclusionActorId = actorId

    if (conclusion === 'victory') {
      state.winnerId = actorId
      return
    }

    state.winnerId = null
  }

  const getBattleConclusion = (): BattleConclusion => state.battleConclusion

  const getBattleConclusionActorId = (): number | null => state.battleConclusionActorId

  const createEvent: CreateEvent = (type, actorId, targetIds, skillId, payload) => {
    eventSequence += 1

    return {
      id: `event_${state.currentTick}_${eventSequence}`,
      type,
      tick: state.currentTick,
      actorId,
      targetIds,
      skillId,
      payload,
    }
  }

  const appendSystemLog = (message: string, meta?: BattleLogMeta) => {
    state.battleLog.push({
      tick: state.currentTick,
      type: 'System',
      message,
      level: meta?.level ?? 'normal',
      topic: meta?.topic,
      relatedStatusVisible: meta?.relatedStatusVisible,
    })

    if (state.battleLog.length > BATTLE_LOG_CAPACITY) {
      const overflow = state.battleLog.length - BATTLE_LOG_CAPACITY
      state.battleLog.splice(0, overflow)
    }
  }

  const syncEventQueueSnapshot = () => {
    state.eventQueue = options.eventQueue.snapshot()
  }

  const getFieldState = (): FieldState | null => {
    return state.fieldState
  }

  const setFieldState = (nextFieldState: FieldState): SetFieldStateResult => {
    const previousFieldState = state.fieldState ? cloneValue(state.fieldState) : null

    state.fieldState = cloneValue(nextFieldState)

    return {
      replaced: previousFieldState !== null,
      previous: previousFieldState,
    }
  }

  const clearFieldState = (): FieldState | null => {
    if (!state.fieldState) {
      return null
    }

    const previousFieldState = cloneValue(state.fieldState)
    state.fieldState = null

    return previousFieldState
  }

  const toSnapshot = (): BattleRuntimeSnapshot => {
    return cloneValue({
      currentTick: state.currentTick,
      phase: state.phase,
      timeScale: state.timeScale,
      participants: state.participants,
      fieldState: state.fieldState,
      eventQueue: state.eventQueue,
      battleLog: state.battleLog,
      winnerId: state.winnerId,
      battleConclusion: state.battleConclusion,
      battleConclusionActorId: state.battleConclusionActorId,
    })
  }

  const emitSnapshot = () => {
    if (listeners.size === 0) {
      return
    }

    const snapshot = toSnapshot()

    listeners.forEach((listener) => {
      listener(snapshot)
    })
  }

  const resetRuntime = (resetHooks: Array<() => void> = []) => {
    const preservedTimeScale = state.timeScale

    state = createInitialState(cloneValue(options.initialParticipants), preservedTimeScale)
    recomputeParticipantsComputedStats(state.participants, state.fieldState, options.getSettingValue)
    eventSequence = 0

    options.eventQueue.clear()
    syncEventQueueSnapshot()

    for (const resetHook of resetHooks) {
      resetHook()
    }
  }

  const getParticipantById = (participantId: number): Character | null => {
    return state.participants.find((participant) => participant.id === participantId) ?? null
  }

  const getFirstAliveParticipantByRole = (role: CombatRole): Character | null => {
    return state.participants.find((participant) => participant.role === role && !participant.isDefeated) ?? null
  }

  const subscribe = (listener: EngineSnapshotListener) => {
    listeners.add(listener)

    return () => {
      listeners.delete(listener)
    }
  }

  return {
    getState,
    setState,
    setBattleConclusion,
    getBattleConclusion,
    getBattleConclusionActorId,
    createEvent,
    appendSystemLog,
    syncEventQueueSnapshot,
    getFieldState,
    setFieldState,
    clearFieldState,
    toSnapshot,
    emitSnapshot,
    subscribe,
    resetRuntime,
    getParticipantById,
    getFirstAliveParticipantByRole,
  }
}
