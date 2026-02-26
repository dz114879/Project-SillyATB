import type {
  Ref,
  ShallowRef,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type {
  BattleConclusion,
  BattleLogMeta,
  BattleRuntimeSnapshot,
  DebugApplyStatusPayload,
  DebugApplyStatusResult,
  DebugEditParticipantStatusPayload,
  DebugEditParticipantStatusResult,
  DebugModifyParticipantStatsPayload,
  DebugModifyParticipantStatsResult,
  DebugQueryParticipantStatusesResult,
  IssueCommandPayload,
} from '@/domain/battle/types'
import type { BattleEngine } from '@/engine/battleEngine'

import type { RuntimeBridge } from '../runtimeBridge'

export interface BattleStoreContext {
  phase: Ref<BattlePhase>
  winnerId: Ref<number | null>
  battleConclusion: Ref<BattleConclusion>
  battleConclusionActorId: Ref<number | null>
  timeScale: Ref<number>
  isPaused: Ref<boolean>
  runtimeSnapshot: ShallowRef<BattleRuntimeSnapshot | null>
  runtimeBridge: RuntimeBridge
  engine: ShallowRef<BattleEngine | null>
  unsubscribeSnapshot: ShallowRef<(() => void) | null>
}

export interface EngineBindingActions {
  cleanupSubscription(): void
  bindEngine(instance: BattleEngine): void
  unbindEngine(): void
  pushRuntimeSnapshot(snapshot: BattleRuntimeSnapshot): void
}

export interface BattleControlActions {
  setTimeScale(nextTimeScale: number): void
  startBattle(): void
  stopBattle(): void
  restartBattle(): void
  pauseBattle(): void
  resumeBattle(): void
  stepBattle(): void
  issueCommand(payload: IssueCommandPayload): void
  appendSystemLog(message: string, meta?: BattleLogMeta): void
  setParticipantTargetRange(participantId: number, nextRange: number): void
}

export interface DebugActions {
  applyDebugStatus(payload: DebugApplyStatusPayload): DebugApplyStatusResult
  queryDebugParticipantStatuses(participantId: number): DebugQueryParticipantStatusesResult
  editDebugParticipantStatus(payload: DebugEditParticipantStatusPayload): DebugEditParticipantStatusResult
  modifyDebugParticipantStats(payload: DebugModifyParticipantStatsPayload): DebugModifyParticipantStatsResult
}
