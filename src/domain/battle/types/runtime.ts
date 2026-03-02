import type {
  BattlePhase,
  CombatRole,
  DurationType,
} from '../enums'

import type {
  AutoSlowMotionMode,
  BattleLocaleCode,
  BattleThemeCode,
  CharacterBaseStatKey,
  CharacterId,
  CommandPanelVisibilityMode,
  FieldDurationType,
  FieldEffectId,
  FieldStateId,
  SkillId,
  StatusEffectId,
} from './base'
import type { Character } from './character'
import type {
  BattleEvent,
  BattleLogEntry,
} from './event'
import type {
  Command,
  SkillEffectResult,
} from './skill'

export type CastSessionStatus = 'active' | 'waiting' | 'completed' | 'cancelled'

export type CastMode = 'normal' | 'entryPassive'

export const BATTLE_CONCLUSIONS = ['none', 'victory', 'draw', 'escape', 'stopped'] as const
export type BattleConclusion = (typeof BATTLE_CONCLUSIONS)[number]

export interface CastSessionRuntimeRecord {
  id: string
  casterId: CharacterId
  skillId: SkillId
  targetIds: CharacterId[]
  stepIndex: number
  totalStepCount: number
  status: CastSessionStatus
  waitPolicy: 'accepted' | 'resolved'
  waitingEffectId?: string
  waitingTargetIds?: CharacterId[]
  waitingResolvedTargetIds?: CharacterId[]
  actionStatusSnapshot: StatusEffectId[]
  resultsByEffectId: Record<string, SkillEffectResult>
  orderedResults: SkillEffectResult[]
  createdAtTick: number
  updatedAtTick: number
  castMode: CastMode
}

export interface CastSessionCancelResult {
  cancelledSessionIds: string[]
}

export interface DebugApplyStatusPayload {
  statusEffectId: StatusEffectId
  duration: number
  stacks?: number
  participantId: CharacterId
}

export type DebugApplyStatusFailureReason =
  | 'engine_unavailable'
  | 'battle_not_running'
  | 'invalid_status_effect'
  | 'invalid_participant'
  | 'invalid_duration'
  | 'invalid_stacks'
  | 'immune'
  | 'apply_failed'

export interface DebugApplyStatusResult {
  success: boolean
  statusEffectId: StatusEffectId
  participantId: CharacterId
  reason?: DebugApplyStatusFailureReason
  participantName?: string
  participantRole?: CombatRole
  statusEffectName?: string
  durationType?: DurationType
  finalDuration?: number
  finalStacks?: number
}

export interface DebugStatusEditorEntry {
  statusEffectId: StatusEffectId
  statusEffectName: string
  durationType: DurationType
  duration: number
  stacks: number
  maxStacks: number
  visible: boolean
  sourceCharacterId: CharacterId
  tags: string[]
}

export type DebugQueryParticipantStatusesFailureReason =
  | 'engine_unavailable'
  | 'battle_not_running'
  | 'invalid_participant'

export interface DebugQueryParticipantStatusesResult {
  success: boolean
  participantId: CharacterId
  reason?: DebugQueryParticipantStatusesFailureReason
  participantName?: string
  participantRole?: CombatRole
  statuses: DebugStatusEditorEntry[]
}

export interface DebugEditParticipantStatusPayload {
  participantId: CharacterId
  statusEffectId: StatusEffectId
  duration: number
  stacks?: number
}

export type DebugEditParticipantStatusFailureReason =
  | 'engine_unavailable'
  | 'battle_not_running'
  | 'invalid_participant'
  | 'status_not_found'
  | 'invalid_duration'
  | 'invalid_stacks'
  | 'apply_failed'

export interface DebugEditParticipantStatusResult {
  success: boolean
  participantId: CharacterId
  statusEffectId: StatusEffectId
  reason?: DebugEditParticipantStatusFailureReason
  participantName?: string
  participantRole?: CombatRole
  statusEffectName?: string
  finalDuration?: number
  finalStacks?: number
  ended?: boolean
}

export type DebugParticipantStatField =
  | 'position'
  | 'size'
  | 'targetRange'
  | `baseStats.${CharacterBaseStatKey}`

export interface DebugModifyParticipantStatUpdate {
  field: DebugParticipantStatField
  value: number
}

export interface DebugModifyParticipantStatsPayload {
  participantId: CharacterId
  updates: DebugModifyParticipantStatUpdate[]
}

export type DebugModifyParticipantStatsFailureReason =
  | 'engine_unavailable'
  | 'battle_not_running'
  | 'invalid_participant'
  | 'empty_updates'
  | 'invalid_field'
  | 'invalid_value'
  | 'apply_failed'

export interface DebugModifyParticipantStatAppliedEntry {
  field: DebugParticipantStatField
  previousValue: number
  nextValue: number
}

export interface DebugPositionOverlapResolution {
  triggered: boolean
  requestedPosition: number
  resolvedPosition: number
}

export interface DebugModifyParticipantStatsResult {
  success: boolean
  participantId: CharacterId
  reason?: DebugModifyParticipantStatsFailureReason
  participantName?: string
  participantRole?: CombatRole
  applied: DebugModifyParticipantStatAppliedEntry[]
  overlapResolution?: DebugPositionOverlapResolution
}

export interface FieldState {
  id: FieldStateId
  effectId?: FieldEffectId
  name: string
  iconId: string
  durationType: FieldDurationType
  remaining: number
  initialRemaining?: number
  periodicTickCounterByTargetId?: Record<CharacterId, number>
  sourceCharacterId: CharacterId
  sourceSkillId?: SkillId
  tags?: string[]
  flavorDescription?: string
  detailDescription?: string
}

export interface SetFieldStateResult {
  replaced: boolean
  previous: FieldState | null
}

export interface BattleState {
  phase: BattlePhase
  currentTick: number
  timeScale: number
  participants: Character[]
  fieldState: FieldState | null
  eventQueue: BattleEvent[]
  pendingCommands: Command[]
  battleLog: BattleLogEntry[]
  winnerId: CharacterId | null
  battleConclusion: BattleConclusion
  battleConclusionActorId: CharacterId | null
}

export interface BattleRuntimeSnapshot {
  currentTick: number
  phase: BattlePhase
  timeScale: number
  participants: Character[]
  fieldState: FieldState | null
  eventQueue: BattleEvent[]
  battleLog: BattleLogEntry[]
  winnerId: CharacterId | null
  battleConclusion: BattleConclusion
  battleConclusionActorId: CharacterId | null
}

export interface BattleUiState {
  selectedSkillId: SkillId | null
  selectedTargetId: CharacterId | null
  localeCode: BattleLocaleCode
  themeCode: BattleThemeCode
  isSlowMotionEnabled: boolean
  commandPanelVisibilityMode: CommandPanelVisibilityMode
  autoSlowMotionMode: AutoSlowMotionMode
  autoSlowMotionMaxDurationTick: number
}
