import type {
  BattleLogMeta,
  Character,
  Command,
  EnemyCastAiConfig,
  FieldState,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import { AI_NO_SKILL_STANDBY_LOG_META } from '../logMeta'
import type { EnemyAiDecisionCache, EnemyAiRuntime } from '../runtime/enemyAiRuntime'
import type {
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from '../systems/commandSystem'
import {
  DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK,
  ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID,
  normalizeEnemyCastAiConfig,
} from './policy'
import { issueEnemyAiSkillCommand } from './commandIssuer'
import { planComplexDistance } from './complexDistancePlanner'
import {
  resolveComplexCastDecision,
  type ComplexCastDecisionResult,
} from './complexPriorityEngine'
import { resolveEnemyDistanceMode } from './distanceModeResolver'
import {
  commitSimpleCycleProgress,
  planSimpleCastSkill,
  type SimpleCastPlanResult,
} from './simpleCastPlanner'
import { planSimpleDistance } from './simpleDistancePlanner'
import { resolvePrimaryTarget } from './targetResolver'
import { applyAiTargetRange } from './targetRangeApplier'

type RuntimeValidateCommand = (context: ValidateCommandContext, options?: ValidateCommandOptions) => CommandValidationResult

export interface EnqueueAutoEnemyCommandsOptions {
  participants: Character[]
  currentTick: number
  fieldState?: FieldState | null
  random: () => number
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  enemyAiRuntime: EnemyAiRuntime
  hasPendingCommandForCaster: (casterId: number) => boolean
  hasQueuedSkillCastStartForCaster: (casterId: number) => boolean
  upsertPendingCommand: (command: Command) => void
  appendLog: (message: string, meta?: BattleLogMeta) => void
  validateCommand?: RuntimeValidateCommand
}

function buildSkillSignature(caster: Character): string {
  return caster.skillList.map((skill) => skill.id).join('|')
}

function readPriorityRecalcIntervalTick(
  getSettingValue: (settingId: string) => BattleSettingValue | undefined,
  fallback: number | undefined,
): number {
  const fallbackValue = Number.isFinite(fallback)
    ? Math.max(1, Math.floor(fallback ?? DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK))
    : DEFAULT_ENEMY_AI_PRIORITY_RECALC_INTERVAL_TICK

  const settingValue = getSettingValue(ENEMY_AI_PRIORITY_RECALC_INTERVAL_SETTING_ID)

  if (typeof settingValue !== 'number' || !Number.isFinite(settingValue)) {
    return fallbackValue
  }

  return Math.max(1, Math.floor(settingValue))
}

function syncRuntimeSignals(
  cache: EnemyAiDecisionCache,
  isReady: boolean,
  skillSignature: string,
  primaryTargetId: number | null,
): void {
  cache.signals.initialized = true
  cache.signals.wasReady = isReady
  cache.signals.lastSkillSignature = skillSignature
  cache.signals.lastPrimaryTargetId = primaryTargetId
}

function isConstantDistanceMode(mode: 'aggressive' | 'balanced' | 'cautious' | 'escape'): boolean {
  return mode === 'aggressive' || mode === 'escape'
}

interface ApplyEnemyDistanceDecisionOptions {
  participants: Character[]
  caster: Character
  aiConfig: EnemyCastAiConfig
  cache: EnemyAiDecisionCache
  currentTick: number
  random: () => number
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  simplePlan: SimpleCastPlanResult | null
  complexDecision: ComplexCastDecisionResult | null
  commandIssued: boolean
  fieldState?: FieldState | null
}

function applyEnemyDistanceDecision(options: ApplyEnemyDistanceDecisionOptions): void {
  const resolvedDistanceMode = resolveEnemyDistanceMode({
    participants: options.participants,
    caster: options.caster,
    config: options.aiConfig.distance,
  })

  let distanceDecisionSource: string = resolvedDistanceMode.enabled ? 'none' : 'disabled'
  let rawTargetRangeDecision: number | null = null

  if (resolvedDistanceMode.enabled) {
    if (options.aiConfig.mode === 'simple') {
      const fallbackSkill = options.simplePlan?.type === 'selected'
        && options.simplePlan.preselectedInvalidated
        && !options.commandIssued
        ? options.simplePlan.skill
        : null

      const simpleDistancePlan = planSimpleDistance({
        caster: options.caster,
        mode: resolvedDistanceMode.mode,
        nextPreselectedSkillId: options.cache.simple.preselectedSkillId,
        fallbackSkill,
      })

      rawTargetRangeDecision = simpleDistancePlan.rawTargetRange
      distanceDecisionSource = simpleDistancePlan.source
    } else {
      let complexDecisionForDistance = options.complexDecision

      if (!complexDecisionForDistance) {
        const priorityRecalcIntervalTick = readPriorityRecalcIntervalTick(
          options.getSettingValue,
          options.aiConfig.complex.recalcIntervalTick,
        )

        complexDecisionForDistance = resolveComplexCastDecision({
          participants: options.participants,
          caster: options.caster,
          config: options.aiConfig.complex,
          cache: options.cache,
          currentTick: options.currentTick,
          priorityRecalcIntervalTick,
          forceRefreshPriorities: false,
          random: options.random,
          fieldState: options.fieldState,
          getSettingValue: options.getSettingValue,
        })
      }

      const complexDistancePlan = planComplexDistance({
        caster: options.caster,
        mode: resolvedDistanceMode.mode,
        prioritySnapshot: complexDecisionForDistance.prioritySnapshot,
      })

      rawTargetRangeDecision = complexDistancePlan.rawTargetRange
      distanceDecisionSource = isConstantDistanceMode(resolvedDistanceMode.mode)
        ? 'constant'
        : (complexDistancePlan.consideredSkillIds.length > 0 ? 'complex_weighted' : 'none')
    }
  }

  const applyResult = applyAiTargetRange(options.caster, rawTargetRangeDecision)
  options.cache.reserved.distanceDecision = {
    enabled: resolvedDistanceMode.enabled,
    mode: resolvedDistanceMode.mode,
    modeStrategy: resolvedDistanceMode.modeStrategy,
    matchedRuleIndex: resolvedDistanceMode.matchedRuleIndex,
    decisionSource: distanceDecisionSource,
    rawTargetRange: rawTargetRangeDecision,
    normalizedTargetRange: applyResult.normalizedTargetRange,
    applied: applyResult.applied,
    decidedAtTick: options.currentTick,
  }
}

export function enqueueAutoEnemyCommands(options: EnqueueAutoEnemyCommandsOptions): void {
  for (const participant of options.participants) {
    if (participant.role !== 'enemy') {
      continue
    }

    const cache = options.enemyAiRuntime.getCache(participant.id)
    const isReady = !participant.isDefeated && participant.chargeState === 'ready'
    const skillSignature = buildSkillSignature(participant)
    const primaryTarget = resolvePrimaryTarget(options.participants, participant)
    const primaryTargetId = primaryTarget?.id ?? null

    let forceRefreshComplexPriorities = false

    if (cache.signals.initialized) {
      const becameReady = !cache.signals.wasReady && isReady
      const skillListChanged = cache.signals.lastSkillSignature !== skillSignature
      const targetChanged = cache.signals.lastPrimaryTargetId !== primaryTargetId

      forceRefreshComplexPriorities = becameReady || skillListChanged || targetChanged

      if (skillListChanged) {
        cache.simple.preselectedSkillId = null
      }

      if (forceRefreshComplexPriorities) {
        options.enemyAiRuntime.invalidateComplexPriorities(participant.id)
      }
    }

    if (!isReady) {
      syncRuntimeSignals(cache, isReady, skillSignature, primaryTargetId)
      continue
    }

    if (
      options.hasPendingCommandForCaster(participant.id)
      || options.hasQueuedSkillCastStartForCaster(participant.id)
    ) {
      syncRuntimeSignals(cache, isReady, skillSignature, primaryTargetId)
      continue
    }

    const aiConfig = normalizeEnemyCastAiConfig(participant.ai)
    let commandIssued = false
    let simplePlan: SimpleCastPlanResult | null = null
    let complexDecision: ComplexCastDecisionResult | null = null

    if (aiConfig.mode === 'simple') {
      simplePlan = planSimpleCastSkill({
        caster: participant,
        config: aiConfig.simple,
        cache,
        random: options.random,
        fieldState: options.fieldState,
        getSettingValue: options.getSettingValue,
      })

      if (simplePlan.type === 'selected') {
        const issueResult = issueEnemyAiSkillCommand({
          participants: options.participants,
          caster: participant,
          skill: simplePlan.skill,
          currentTick: options.currentTick,
          fieldState: options.fieldState,
          getSettingValue: options.getSettingValue,
          upsertPendingCommand: options.upsertPendingCommand,
          appendLog: options.appendLog,
          validateCommand: options.validateCommand,
        })

        if (issueResult.ok) {
          commandIssued = true
          commitSimpleCycleProgress({
            caster: participant,
            config: aiConfig.simple,
            cache,
            random: options.random,
          })
        } else {
          cache.simple.preselectedSkillId = null
        }
      }
    } else {
      const priorityRecalcIntervalTick = readPriorityRecalcIntervalTick(
        options.getSettingValue,
        aiConfig.complex.recalcIntervalTick,
      )

      complexDecision = resolveComplexCastDecision({
        participants: options.participants,
        caster: participant,
        config: aiConfig.complex,
        cache,
        currentTick: options.currentTick,
        priorityRecalcIntervalTick,
        forceRefreshPriorities: forceRefreshComplexPriorities,
        random: options.random,
        fieldState: options.fieldState,
        getSettingValue: options.getSettingValue,
      })

      if (complexDecision.type === 'selected') {
        const issueResult = issueEnemyAiSkillCommand({
          participants: options.participants,
          caster: participant,
          skill: complexDecision.skill,
          currentTick: options.currentTick,
          fieldState: options.fieldState,
          getSettingValue: options.getSettingValue,
          upsertPendingCommand: options.upsertPendingCommand,
          appendLog: options.appendLog,
          validateCommand: options.validateCommand,
        })

        if (issueResult.ok) {
          commandIssued = true
        } else if (complexDecision.usedCachedPriorities) {
          options.enemyAiRuntime.invalidateComplexPriorities(participant.id)
        }
      }
    }

    applyEnemyDistanceDecision({
      participants: options.participants,
      caster: participant,
      aiConfig,
      cache,
      currentTick: options.currentTick,
      random: options.random,
      getSettingValue: options.getSettingValue,
      simplePlan,
      complexDecision,
      commandIssued,
      fieldState: options.fieldState,
    })

    if (!commandIssued && participant.skillList.length > 0) {
      options.appendLog(
        `${participant.name}（AI）暂无可用技能，保持待命。`,
        AI_NO_SKILL_STANDBY_LOG_META,
      )
    }

    syncRuntimeSignals(cache, isReady, skillSignature, primaryTargetId)
  }
}

export interface EnqueueInitialEnemyDistanceDecisionsOptions {
  participants: Character[]
  currentTick: number
  random: () => number
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
  enemyAiRuntime: EnemyAiRuntime
  fieldState?: FieldState | null
}

export function enqueueInitialEnemyDistanceDecisions(options: EnqueueInitialEnemyDistanceDecisionsOptions): void {
  for (const participant of options.participants) {
    if (participant.role !== 'enemy' || participant.isDefeated) {
      continue
    }

    const cache = options.enemyAiRuntime.getCache(participant.id)
    const aiConfig = normalizeEnemyCastAiConfig(participant.ai)

    applyEnemyDistanceDecision({
      participants: options.participants,
      caster: participant,
      aiConfig,
      cache,
      currentTick: options.currentTick,
      random: options.random,
      getSettingValue: options.getSettingValue,
      simplePlan: null,
      complexDecision: null,
      commandIssued: false,
      fieldState: options.fieldState,
    })
  }
}
