import type {
  BattleEvent,
  BattleConclusion,
  BattleLogMeta,
  CastSessionRuntimeRecord,
  Character,
  SkillEffectResult,
  CastMode,
  FieldState,
  SetFieldStateResult,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { BattleHookName } from '../hooks/hookBus'
import type { CustomEffectExecutorRegistry } from '@/mods/runtime/registry/customEffectExecutorRegistry'
import type { AttackOutcomeEvaluator } from '@/mods/runtime/registry/attackOutcomeRuleRegistry'
import type {
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from '../systems/commandSystem'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

export interface CreateCastSessionPayload {
  casterId: number
  skillId: string
  targetIds: number[]
  totalStepCount: number
  actionStatusSnapshot: string[]
  waitPolicy?: 'accepted' | 'resolved'
  castMode?: CastMode
}

export interface BattleEventHandlerContext {
  participants: Character[]
  currentTick: number
  getParticipantById: (participantId: number) => Character | null
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
  createEvent: CreateEvent
  enqueueEvent: (event: BattleEvent) => void
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  setBattleConclusion: (conclusion: BattleConclusion, actorId?: number | null) => void
  getBattleConclusion: () => BattleConclusion
  getBattleConclusionActorId: () => number | null
  getFieldState: () => FieldState | null
  setFieldState: (nextFieldState: FieldState) => SetFieldStateResult
  clearFieldState: (reason?: string) => FieldState | null
  deferSkillCastStartEvent: (
    event: BattleEvent,
    casterName: string,
    skillId: string,
    reason: string,
    deferredKey: string,
  ) => void
  createCastSession: (payload: CreateCastSessionPayload) => CastSessionRuntimeRecord
  getCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  getCastSessionByCaster: (casterId: number) => CastSessionRuntimeRecord | null
  appendCastSessionEffectResult: (castSessionId: string, result: SkillEffectResult) => CastSessionRuntimeRecord | null
  advanceCastSessionStep: (castSessionId: string) => CastSessionRuntimeRecord | null
  markCastSessionWaiting: (
    castSessionId: string,
    waitingEffectId: string,
    waitingTargetIds: number[],
  ) => CastSessionRuntimeRecord | null
  markCastSessionTargetResolved: (
    castSessionId: string,
    waitingEffectId: string,
    targetId: number,
  ) => CastSessionRuntimeRecord | null
  completeCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  cancelCastSession: (castSessionId: string, reason: string) => CastSessionRuntimeRecord | null
  cancelCastSessionsByCaster: (casterId: number, reason: string) => string[]
  validateCommand: (
    context: ValidateCommandContext,
    options?: ValidateCommandOptions,
  ) => CommandValidationResult
  customEffectExecutorRegistry: CustomEffectExecutorRegistry
  evaluateAttackOutcome: AttackOutcomeEvaluator
}

export interface BattleEventHandlerResult {
  metadata?: Record<string, unknown>
}

export type BattleEventHandler = (
  event: BattleEvent,
  context: BattleEventHandlerContext,
) => BattleEventHandlerResult
