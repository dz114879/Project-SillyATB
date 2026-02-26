import { defineStore } from 'pinia'
import {
  computed,
  markRaw,
  ref,
  shallowRef,
} from 'vue'

import {
  DEFAULT_TIME_SCALE,
} from '../domain/battle/constants'
import type { BattlePhase } from '../domain/battle/enums'
import type {
  BattleConclusion,
  BattleRuntimeSnapshot,
} from '../domain/battle/types'
import type { BattleEngine } from '../engine/battleEngine'

import { createBattleControlActions } from './battleStore/actions/battleControlActions'
import { createDebugActions } from './battleStore/actions/debugActions'
import { createEngineBindingActions } from './battleStore/actions/engineBindingActions'
import type { BattleStoreContext } from './battleStore/types'
import { createRuntimeBridge } from './runtimeBridge'

export const useBattleStore = defineStore('battle', () => {
  const phase = ref<BattlePhase>('idle')
  const winnerId = ref<number | null>(null)
  const battleConclusion = ref<BattleConclusion>('none')
  const battleConclusionActorId = ref<number | null>(null)

  const timeScale = ref(DEFAULT_TIME_SCALE)
  const isPaused = ref(false)

  const runtimeSnapshot = shallowRef<BattleRuntimeSnapshot | null>(null)
  const runtimeBridge = markRaw(createRuntimeBridge(runtimeSnapshot))

  const engine = shallowRef<BattleEngine | null>(null)
  const unsubscribeSnapshot = shallowRef<(() => void) | null>(null)

  const context: BattleStoreContext = {
    phase,
    winnerId,
    battleConclusion,
    battleConclusionActorId,
    timeScale,
    isPaused,
    runtimeSnapshot,
    runtimeBridge,
    engine,
    unsubscribeSnapshot,
  }

  const {
    bindEngine,
    pushRuntimeSnapshot,
    unbindEngine,
  } = createEngineBindingActions(context)

  const {
    appendSystemLog,
    issueCommand,
    pauseBattle,
    restartBattle,
    resumeBattle,
    setParticipantTargetRange,
    setTimeScale,
    startBattle,
    stepBattle,
    stopBattle,
  } = createBattleControlActions(context)

  const {
    applyDebugStatus,
    editDebugParticipantStatus,
    modifyDebugParticipantStats,
    queryDebugParticipantStatuses,
  } = createDebugActions(context)

  const hasActiveBattle = computed(() => phase.value === 'running')
  const participants = computed(() => runtimeSnapshot.value?.participants ?? [])

  return {
    phase,
    winnerId,
    battleConclusion,
    battleConclusionActorId,
    timeScale,
    isPaused,
    runtimeSnapshot,
    engine,
    hasActiveBattle,
    participants,
    bindEngine,
    unbindEngine,
    pushRuntimeSnapshot,
    startBattle,
    stopBattle,
    restartBattle,
    pauseBattle,
    resumeBattle,
    stepBattle,
    issueCommand,
    applyDebugStatus,
    queryDebugParticipantStatuses,
    editDebugParticipantStatus,
    modifyDebugParticipantStats,
    appendSystemLog,
    setParticipantTargetRange,
    setTimeScale,
  }
})
