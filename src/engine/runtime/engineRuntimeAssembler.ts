import type {
  BattleEvent,
  Character,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import type { EventQueue } from '../eventQueue'
import {
  createHookBus,
  type BattleHookName,
  type HookBus,
} from '../hooks/hookBus'
import {
  createModifierPipeline,
  type ModifierPipeline,
} from '../hooks/pipeline'
import {
  createCastSessionRuntime,
  type CastSessionRuntime,
} from './castSessionRuntime'
import {
  createDebugStatusRuntime,
  type DebugStatusRuntime,
} from './debugStatusRuntime'
import {
  createEventQueueRuntime,
  type EventQueueRuntime,
} from './eventQueueRuntime'
import {
  createDebugStatusEditorRuntime,
  type DebugStatusEditorRuntime,
} from './debugStatusEditorRuntime'
import {
  createDebugStatModifierRuntime,
  type DebugStatModifierRuntime,
} from './debugStatModifierRuntime'
import {
  createExpiredStatusRuntime,
  type ExpiredStatusRuntime,
} from './expiredStatusRuntime'
import {
  createCastSessionContextAdapter,
  type CastSessionContextAdapter,
} from './castSessionContextAdapter'
import type { EngineStateRuntime } from './engineStateRuntime'
import {
  createEnemyAiRuntime,
  type EnemyAiRuntime,
} from './enemyAiRuntime'
import type { CustomEffectExecutorRegistry } from '@/mods/runtime/registry/customEffectExecutorRegistry'
import type { AttackOutcomeEvaluator } from '@/mods/runtime/registry/attackOutcomeRuleRegistry'
import type {
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from '../systems/commandSystem'

interface CreateEngineRuntimeAssemblerOptions {
  stateRuntime: EngineStateRuntime
  eventQueue: EventQueue
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  customEffectExecutorRegistry: CustomEffectExecutorRegistry
  evaluateAttackOutcome: AttackOutcomeEvaluator
  validateCommand: (
    context: ValidateCommandContext,
    options?: ValidateCommandOptions,
  ) => CommandValidationResult
}

export interface EngineRuntimeAssemblerResult {
  hookBus: HookBus
  modifierPipeline: ModifierPipeline
  castSessionRuntime: CastSessionRuntime
  castSessionAdapter: CastSessionContextAdapter
  eventQueueRuntime: EventQueueRuntime
  debugStatusRuntime: DebugStatusRuntime
  expiredStatusRuntime: ExpiredStatusRuntime
  debugStatusEditorRuntime: DebugStatusEditorRuntime
  debugStatModifierRuntime: DebugStatModifierRuntime
  hasQueuedSkillCastStartForCaster: (casterId: number) => boolean
  hasQueuedDefeatForTarget: (targetId: number) => boolean
  enemyAiRuntime: EnemyAiRuntime
  emitHook: (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => void
}

export function createEngineRuntimeAssembler(options: CreateEngineRuntimeAssemblerOptions): EngineRuntimeAssemblerResult {
  const hookBus = createHookBus()
  const modifierPipeline = createModifierPipeline()
  const enemyAiRuntime = createEnemyAiRuntime()

  const hasQueuedSkillCastStartForCaster = (casterId: number): boolean => {
    return options.eventQueue
      .snapshot()
      .some((event) => event.type === 'SkillCastStart' && event.actorId === casterId)
  }

  const hasQueuedDefeatForTarget = (targetId: number): boolean => {
    return options.eventQueue
      .snapshot()
      .some((event) => event.type === 'Defeat' && event.targetIds.includes(targetId))
  }

  const castSessionRuntime = createCastSessionRuntime({
    getCurrentTick: () => options.stateRuntime.getState().currentTick,
    getParticipantById: options.stateRuntime.getParticipantById,
  })

  const castSessionAdapter = createCastSessionContextAdapter({
    getCastSessionRuntime: () => castSessionRuntime,
  })

  const emitHook = (hookName: BattleHookName, event: BattleEvent, metadata?: Record<string, unknown>) => {
    const state = options.stateRuntime.getState()
    const actor = options.stateRuntime.getParticipantById(event.actorId)
    const targets = event.targetIds
      .map((targetId) => options.stateRuntime.getParticipantById(targetId))
      .filter((target): target is Character => target !== null)

    hookBus.emit(hookName, {
      event,
      participants: state.participants,
      actor,
      targets,
      metadata,
    })
  }

  const debugStatusRuntime = createDebugStatusRuntime({
    getParticipants: () => options.stateRuntime.getState().participants,
    getParticipantById: options.stateRuntime.getParticipantById,
    appendSystemLog: options.stateRuntime.appendSystemLog,
    getFieldState: options.stateRuntime.getFieldState,
    getSettingValue: options.getSettingValue,
  })

  const expiredStatusRuntime = createExpiredStatusRuntime({
    eventQueue: options.eventQueue,
    appendSystemLog: options.stateRuntime.appendSystemLog,
    createEvent: options.stateRuntime.createEvent,
    emitHook,
    hasQueuedDefeatForTarget,
    syncEventQueueSnapshot: options.stateRuntime.syncEventQueueSnapshot,
  })

  const debugStatusEditorRuntime = createDebugStatusEditorRuntime({
    getParticipants: () => options.stateRuntime.getState().participants,
    getParticipantById: options.stateRuntime.getParticipantById,
    appendSystemLog: options.stateRuntime.appendSystemLog,
    handleExpiredStatuses: expiredStatusRuntime.handleExpiredStatuses,
    getFieldState: options.stateRuntime.getFieldState,
    getSettingValue: options.getSettingValue,
  })

  const eventQueueRuntime = createEventQueueRuntime({
    getParticipants: () => options.stateRuntime.getState().participants,
    getCurrentTick: () => options.stateRuntime.getState().currentTick,
    eventQueue: options.eventQueue,
    modifierPipeline,
    appendSystemLog: options.stateRuntime.appendSystemLog,
    emitHook,
    createEvent: options.stateRuntime.createEvent,
    getParticipantById: options.stateRuntime.getParticipantById,
    hasQueuedDefeatForTarget,
    getSettingValue: options.getSettingValue,
    syncEventQueueSnapshot: options.stateRuntime.syncEventQueueSnapshot,
    createCastSession: castSessionAdapter.createCastSession,
    getCastSession: castSessionAdapter.getCastSession,
    getFieldState: options.stateRuntime.getFieldState,
    setFieldState: options.stateRuntime.setFieldState,
    clearFieldState: options.stateRuntime.clearFieldState,
    setBattleConclusion: options.stateRuntime.setBattleConclusion,
    getBattleConclusion: options.stateRuntime.getBattleConclusion,
    getBattleConclusionActorId: options.stateRuntime.getBattleConclusionActorId,
    getCastSessionByCaster: castSessionAdapter.getCastSessionByCaster,
    appendCastSessionEffectResult: castSessionAdapter.appendCastSessionEffectResult,
    advanceCastSessionStep: castSessionAdapter.advanceCastSessionStep,
    markCastSessionWaiting: castSessionAdapter.markCastSessionWaiting,
    markCastSessionTargetResolved: castSessionAdapter.markCastSessionTargetResolved,
    completeCastSession: castSessionAdapter.completeCastSession,
    cancelCastSession: castSessionAdapter.cancelCastSession,
    cancelCastSessionsByCaster: castSessionAdapter.cancelCastSessionsByCaster,
    validateCommand: options.validateCommand,
    customEffectExecutorRegistry: options.customEffectExecutorRegistry,
    evaluateAttackOutcome: options.evaluateAttackOutcome,
  })

  const debugStatModifierRuntime = createDebugStatModifierRuntime({
    getParticipants: () => options.stateRuntime.getState().participants,
    getParticipantById: options.stateRuntime.getParticipantById,
    appendSystemLog: options.stateRuntime.appendSystemLog,
    getFieldState: options.stateRuntime.getFieldState,
    getSettingValue: options.getSettingValue,
  })

  return {
    hookBus,
    modifierPipeline,
    castSessionRuntime,
    castSessionAdapter,
    eventQueueRuntime,
    debugStatusRuntime,
    expiredStatusRuntime,
    debugStatusEditorRuntime,
    debugStatModifierRuntime,
    hasQueuedSkillCastStartForCaster,
    hasQueuedDefeatForTarget,
    enemyAiRuntime,
    emitHook,
  }
}
