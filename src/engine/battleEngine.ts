import {
  DEFAULT_TIME_SCALE,
} from '../domain/battle/constants'
import type {
  BattleLogMeta,
  BattleRuntimeSnapshot,
  Character,
  Command,
  DebugApplyStatusPayload,
  DebugEditParticipantStatusPayload,
  DebugEditParticipantStatusResult,
  DebugModifyParticipantStatsPayload,
  DebugModifyParticipantStatsResult,
  DebugApplyStatusResult,
  DebugQueryParticipantStatusesResult,
} from '../domain/battle/types'
import { clampTimeScale } from '../domain/battle/tickTiming'
import type { BattleSettingValue } from '../domain/settings/types'
import {
  applyModDataExtensions,
  createDefaultParticipants,
} from '../data/registry'
import type {
  BattleHookHandler,
  BattleHookName,
} from './hooks/hookBus'
import {
  createEventQueue,
  type EventQueue,
} from './eventQueue'
import { runBattleStep } from './runtime/battleStepRunner'
import { enqueueInitialEnemyDistanceDecisions } from './ai/enemyAutoCommand'
import { cloneValue } from './runtime/runtimeFactory'
import {
  createTickScheduler,
  type TickScheduler,
} from './tickScheduler'
import { runEntryAutoCastStartup } from './runtime/entryAutoCastStartup'
import {
  createEngineStateRuntime,
  type EngineSnapshotListener,
} from './runtime/engineStateRuntime'
import {
  createEngineRuntimeAssembler,
} from './runtime/engineRuntimeAssembler'
import {
  createEngineLifecycleController,
  type EngineLifecycleController,
} from './runtime/engineLifecycleController'
import { createEngineCommandApi } from './runtime/engineCommandApi'
import {
  buildModLoadPlan,
  createDiscoveredModsFromList,
} from '../mods/runtime/loader/buildModLoadPlan'
import {
  defaultModLoadPlan,
} from '../mods/runtime/defaultMods'
import {
  collectModDataExtensions,
} from '../mods/runtime/data/collectModDataExtensions'
import { createModLogger } from '../mods/runtime/logger'
import { createModRuntime } from '../mods/runtime/integration/createModRuntime'
import { applyModToEngine } from '../mods/runtime/integration/applyModToEngine'
import type { AtbMod } from '../mods/runtime/types'
import {
  createCommandRuleRegistry,
} from '../mods/runtime/registry/commandRuleRegistry'
import {
  createAttackOutcomeRuleRegistry,
} from '../mods/runtime/registry/attackOutcomeRuleRegistry'
import {
  createCustomEffectExecutorRegistry,
} from '../mods/runtime/registry/customEffectExecutorRegistry'
import {
  createTickSystemRegistry,
} from '../mods/runtime/registry/tickSystemRegistry'
import {
  validateCommand as validateRuntimeCommand,
} from './systems/commandSystem'
import type { CommandValidationResult, ValidateCommandContext, ValidateCommandOptions } from './systems/commandSystem'
import { createModCommandRuleEvaluator } from '../mods/runtime/integration/createModCommandRuleEvaluator'
import { createModTickSystemRunner } from '../mods/runtime/integration/createModTickSystemRunner'
import { createModAttackOutcomeEvaluator } from '../mods/runtime/integration/createModAttackOutcomeEvaluator'

export type SnapshotListener = EngineSnapshotListener

export interface BattleEngine {
  start(): void
  stop(): void
  pause(): void
  resume(): void
  step(): void
  appendSystemLog(message: string, meta?: BattleLogMeta): void
  issueCommand(command: Command): void
  validateCommand(command: Command, options?: ValidateCommandOptions): CommandValidationResult
  applyDebugStatus(payload: DebugApplyStatusPayload): DebugApplyStatusResult
  queryDebugParticipantStatuses(participantId: number): DebugQueryParticipantStatusesResult
  editDebugParticipantStatus(payload: DebugEditParticipantStatusPayload): DebugEditParticipantStatusResult
  modifyDebugParticipantStats(payload: DebugModifyParticipantStatsPayload): DebugModifyParticipantStatsResult
  setTimeScale(timeScale: number): void
  setParticipantTargetRange(participantId: number, nextRange: number): void
  onHook(hookName: BattleHookName, handler: BattleHookHandler): () => void
  getSnapshot(): BattleRuntimeSnapshot
  subscribe(listener: SnapshotListener): () => void
}

export interface CreateBattleEngineSchedulerFactoryDeps {
  onTick: () => void
  getTimeScale: () => number
}

export type BattleEngineSchedulerFactory = (
  deps: CreateBattleEngineSchedulerFactoryDeps,
) => TickScheduler

export interface CreateBattleEngineOptions {
  participants?: Character[]
  timeScale?: number
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
  eventQueue?: EventQueue
  schedulerFactory?: BattleEngineSchedulerFactory
  random?: () => number
  mods?: AtbMod[]
}

export function createBattleEngine(options: CreateBattleEngineOptions = {}): BattleEngine {
  const initialTimeScale = clampTimeScale(options.timeScale ?? DEFAULT_TIME_SCALE)
  const random = options.random ?? Math.random
  const getSettingValue = options.getSettingValue ?? (() => undefined)

  const eventQueue = options.eventQueue ?? createEventQueue()

  const modLoadPlan = options.mods
    ? buildModLoadPlan({
      discoveredMods: createDiscoveredModsFromList(options.mods, 'createBattleEngine.options.mods'),
    })
    : defaultModLoadPlan

  const modDataExtensions = collectModDataExtensions(modLoadPlan.sortedMods)
  applyModDataExtensions(modDataExtensions.data)

  const initialParticipants = cloneValue(options.participants ?? createDefaultParticipants())

  const stateRuntime = createEngineStateRuntime({
    initialParticipants,
    initialTimeScale,
    eventQueue,
    getSettingValue,
  })

  const modLogger = createModLogger({
    appendSystemLog: stateRuntime.appendSystemLog,
  })

  for (const warning of modLoadPlan.warnings) {
    modLogger.warn(warning)
    modLogger.system(warning)
  }

  for (const error of modLoadPlan.errors) {
    modLogger.error(error)
    modLogger.system(error)
  }

  for (const warning of modDataExtensions.warnings) {
    modLogger.warn(warning)
    modLogger.system(warning)
  }

  for (const error of modDataExtensions.errors) {
    modLogger.error(error)
    modLogger.system(error)
  }

  if (import.meta.env.DEV) {
    modLogger.debug(
      `本次引擎实例可加载 mod：${modLoadPlan.sortedMods.length} 个。`,
      modLoadPlan.sortedMods.map((mod) => `${mod.manifest.id}@${mod.manifest.version}`),
    )
  }

  const modRegistries = {
    customEffectExecutor: createCustomEffectExecutorRegistry(),
    commandRule: createCommandRuleRegistry(),
    tickSystem: createTickSystemRegistry(),
    attackOutcomeRule: createAttackOutcomeRuleRegistry(),
  }

  const modRuntime = createModRuntime({
    mods: modLoadPlan.sortedMods,
    appendSystemLog: stateRuntime.appendSystemLog,
    logger: modLogger,
    registries: modRegistries,
  })

  const modCommandRuleEvaluator = createModCommandRuleEvaluator({
    commandRuleRegistry: modRegistries.commandRule,
    modLogger,
  })

  const modAttackOutcomeEvaluator = createModAttackOutcomeEvaluator({
    attackOutcomeRuleRegistry: modRegistries.attackOutcomeRule,
    modLogger,
  })

  const modTickSystemRunner = createModTickSystemRunner({
    tickSystemRegistry: modRegistries.tickSystem,
    modLogger,
  })

  const runtimeValidateCommand = (
    context: ValidateCommandContext,
    validateOptions: ValidateCommandOptions = {},
  ) => {
    return validateRuntimeCommand(context, {
      ...validateOptions,
      evaluateModCommandRules: modCommandRuleEvaluator,
    })
  }

  const runtimeAssembler = createEngineRuntimeAssembler({
    stateRuntime,
    eventQueue,
    getSettingValue,
    customEffectExecutorRegistry: modRegistries.customEffectExecutor,
    validateCommand: runtimeValidateCommand,
    evaluateAttackOutcome: modAttackOutcomeEvaluator,
  })

  const schedulerFactory: BattleEngineSchedulerFactory =
    options.schedulerFactory
    ?? ((deps) => createTickScheduler(deps))

  let lifecycleController: EngineLifecycleController | null = null

  const scheduler = schedulerFactory({
    onTick: () => {
      lifecycleController?.step()
    },
    getTimeScale: () => stateRuntime.getState().timeScale,
  })

  const runBattleStepOnce = () => {
    runBattleStep({
      state: stateRuntime.getState(),
      eventQueue,
      createEvent: stateRuntime.createEvent,
      appendSystemLog: stateRuntime.appendSystemLog,
      syncEventQueueSnapshot: stateRuntime.syncEventQueueSnapshot,
      hasQueuedSkillCastStartForCaster: runtimeAssembler.hasQueuedSkillCastStartForCaster,
      processEventQueue: runtimeAssembler.eventQueueRuntime.processEventQueue,
      runModTickSystems: () => {
        const state = stateRuntime.getState()

        modTickSystemRunner({
          currentTick: state.currentTick,
          participants: state.participants,
          createEvent: stateRuntime.createEvent,
          enqueueEvent: (event) => {
            eventQueue.enqueue(event)
          },
          appendSystemLog: stateRuntime.appendSystemLog,
          getFieldState: stateRuntime.getFieldState,
          setFieldState: stateRuntime.setFieldState,
          clearFieldState: stateRuntime.clearFieldState,
        })
      },
      validateCommand: runtimeValidateCommand,
      handleExpiredStatuses: runtimeAssembler.expiredStatusRuntime.handleExpiredStatuses,
      hasQueuedDefeatForTarget: runtimeAssembler.hasQueuedDefeatForTarget,
      emitHook: runtimeAssembler.emitHook,
      random,
      getSettingValue,
      enemyAiRuntime: runtimeAssembler.enemyAiRuntime,
    })
  }

  lifecycleController = createEngineLifecycleController({
    getState: stateRuntime.getState,
    resetRuntime: () => {
      stateRuntime.resetRuntime([
        runtimeAssembler.castSessionRuntime.reset,
        runtimeAssembler.enemyAiRuntime.reset,
      ])
    },
    scheduler,
    appendSystemLog: stateRuntime.appendSystemLog,
    emitSnapshot: stateRuntime.emitSnapshot,
    runBattleStep: runBattleStepOnce,
    runEntryAutoCastStartup: (resolveBattleResult) => {
      runEntryAutoCastStartup({
        participants: stateRuntime.getState().participants,
        createEvent: stateRuntime.createEvent,
        enqueueEvent: (event) => {
          eventQueue.enqueue(event)
        },
        processEventQueue: runtimeAssembler.eventQueueRuntime.processEventQueue,
        syncEventQueueSnapshot: stateRuntime.syncEventQueueSnapshot,
        appendSystemLog: stateRuntime.appendSystemLog,
        resolveBattleResult,
        random,
      })
    },
    runInitialEnemyDistanceSync: () => {
      enqueueInitialEnemyDistanceDecisions({
        participants: stateRuntime.getState().participants,
        currentTick: stateRuntime.getState().currentTick,
        fieldState: stateRuntime.getFieldState(),
        random,
        getSettingValue,
        enemyAiRuntime: runtimeAssembler.enemyAiRuntime,
      })
    },
    emitHook: runtimeAssembler.emitHook,
    createEvent: stateRuntime.createEvent,
  })

  const modLifecycleIntegration = applyModToEngine(modRuntime)

  const commandApi = createEngineCommandApi({
    getState: stateRuntime.getState,
    emitSnapshot: stateRuntime.emitSnapshot,
    appendSystemLog: stateRuntime.appendSystemLog,
    getParticipantById: stateRuntime.getParticipantById,
    debugStatusRuntime: runtimeAssembler.debugStatusRuntime,
    debugStatusEditorRuntime: runtimeAssembler.debugStatusEditorRuntime,
    debugStatModifierRuntime: runtimeAssembler.debugStatModifierRuntime,
  })

  stateRuntime.syncEventQueueSnapshot()

  return {
    start() {
      modLifecycleIntegration.onBeforeStart(stateRuntime.getState().phase)
      lifecycleController.start()
    },
    stop() {
      lifecycleController.stop()
      modLifecycleIntegration.onAfterStop()
    },
    pause() {
      lifecycleController.pause()
    },
    resume() {
      lifecycleController.resume()
    },
    step() {
      lifecycleController.step()
    },
    appendSystemLog(message, meta) {
      commandApi.appendSystemLog(message, meta)
    },
    issueCommand(command) {
      commandApi.issueCommand(command)
    },
    validateCommand(command, validateOptions) {
      return runtimeValidateCommand({
        participants: stateRuntime.getState().participants,
        command,
        fieldState: stateRuntime.getFieldState(),
        getSettingValue,
      }, validateOptions)
    },
    applyDebugStatus(payload) {
      return commandApi.applyDebugStatus(payload)
    },
    setTimeScale(timeScale) {
      commandApi.setTimeScale(timeScale)
    },
    queryDebugParticipantStatuses(participantId) {
      return commandApi.queryDebugParticipantStatuses(participantId)
    },
    editDebugParticipantStatus(payload) {
      return commandApi.editDebugParticipantStatus(payload)
    },
    modifyDebugParticipantStats(payload) {
      return commandApi.modifyDebugParticipantStats(payload)
    },
    setParticipantTargetRange(participantId, nextRange) {
      commandApi.setParticipantTargetRange(participantId, nextRange)
    },
    onHook(hookName, handler) {
      return runtimeAssembler.hookBus.on(hookName, handler)
    },
    getSnapshot() {
      return stateRuntime.toSnapshot()
    },
    subscribe(listener) {
      return stateRuntime.subscribe(listener)
    },
  }
}
