import type {
  BattleEvent,
  BattleConclusion,
  BattleLogMeta,
  CastSessionRuntimeRecord,
  Character,
  SkillEffectResult,
  FieldState,
  SetFieldStateResult,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EventQueue } from '../eventQueue'
import type { BattleHookName } from '../hooks/hookBus'
import type { ModifierPipeline } from '../hooks/pipeline'
import { processBattleEventQueue } from '../events/processEventQueue'
import type { CreateCastSessionPayload } from '../events/types'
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

interface CreateEventQueueRuntimeOptions {
  getParticipants: () => Character[]
  getCurrentTick: () => number
  eventQueue: EventQueue
  modifierPipeline: ModifierPipeline
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
  createEvent: CreateEvent
  getParticipantById: (participantId: number) => Character | null
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  syncEventQueueSnapshot: () => void
  createCastSession: (payload: CreateCastSessionPayload) => CastSessionRuntimeRecord
  getCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  getCastSessionByCaster: (casterId: number) => CastSessionRuntimeRecord | null
  getFieldState: () => FieldState | null
  setFieldState: (nextFieldState: FieldState) => SetFieldStateResult
  clearFieldState: (reason?: string) => FieldState | null
  setBattleConclusion: (conclusion: BattleConclusion, actorId?: number | null) => void
  getBattleConclusion: () => BattleConclusion
  getBattleConclusionActorId: () => number | null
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

export interface EventQueueRuntime {
  processEventQueue: () => void
}

export function createEventQueueRuntime(options: CreateEventQueueRuntimeOptions): EventQueueRuntime {
  return {
    processEventQueue: () => {
      processBattleEventQueue({
        participants: options.getParticipants(),
        currentTick: options.getCurrentTick(),
        eventQueue: options.eventQueue,
        modifierPipeline: options.modifierPipeline,
        appendSystemLog: options.appendSystemLog,
        emitHook: options.emitHook,
        createEvent: options.createEvent,
        getParticipantById: options.getParticipantById,
        hasQueuedDefeatForTarget: options.hasQueuedDefeatForTarget,
        getSettingValue: options.getSettingValue,
        syncEventQueueSnapshot: options.syncEventQueueSnapshot,
        createCastSession: options.createCastSession,
        getCastSession: options.getCastSession,
        getCastSessionByCaster: options.getCastSessionByCaster,
        getFieldState: options.getFieldState,
        setFieldState: options.setFieldState,
        clearFieldState: options.clearFieldState,
        setBattleConclusion: options.setBattleConclusion,
        getBattleConclusion: options.getBattleConclusion,
        getBattleConclusionActorId: options.getBattleConclusionActorId,
        appendCastSessionEffectResult: options.appendCastSessionEffectResult,
        advanceCastSessionStep: options.advanceCastSessionStep,
        markCastSessionWaiting: options.markCastSessionWaiting,
        markCastSessionTargetResolved: options.markCastSessionTargetResolved,
        completeCastSession: options.completeCastSession,
        cancelCastSession: options.cancelCastSession,
        cancelCastSessionsByCaster: options.cancelCastSessionsByCaster,
        validateCommand: options.validateCommand,
        customEffectExecutorRegistry: options.customEffectExecutorRegistry,
        evaluateAttackOutcome: options.evaluateAttackOutcome,
      })
    },
  }
}
