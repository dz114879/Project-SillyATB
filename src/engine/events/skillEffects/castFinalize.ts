import type {
  BattleEvent,
  Character,
  Skill,
  SkillEffect,
  SkillEffectResolvedResult,
  CastMode,
} from '../../../domain/battle/types'
import { createHiddenStatusLogMeta } from '../../logMeta'
import {
  applyStatusOnExpireTrigger,
  consumeActionStatusEffects,
  consumeEnemyActionStatusEffects,
  recomputeParticipantsComputedStats,
} from '../../systems/statusSystem'
import { applyRecoveryAndCooldown } from '../../systems/skillSystem'
import type { BattleEventHandlerContext } from '../types'
import { buildCastAggregateSummary } from './resultFactory'
import { emitStatusExpiredHook } from './statusExecutors'
import { getSkillById } from '../../../data/registry'

function isEscapeSkill(skill: Skill): boolean {
  return skill.battleOutcomeOnCastComplete === 'escape'
}

function tryApplyEscapeConclusion(
  context: BattleEventHandlerContext,
  caster: Character,
  skill: Skill,
  summary: ReturnType<typeof buildCastAggregateSummary>,
): void {
  if (!isEscapeSkill(skill) || !summary.anySuccess || context.getBattleConclusion() !== 'none') {
    return
  }

  context.setBattleConclusion('escape', caster.id)
  const roleLabel = caster.role === 'ally' ? '我方' : '敌方'
  context.appendSystemLog(`战斗结局触发：${roleLabel} ${caster.name} 成功脱离。`)
}

function applyCastCompletion(
  sourceEvent: BattleEvent,
  context: BattleEventHandlerContext,
  caster: Character,
  skill: Skill,
  actionStatusSnapshot: string[],
): void {
  applyRecoveryAndCooldown(caster, skill)

  const actionStatusSnapshotSet = new Set(actionStatusSnapshot)
  const expiredActionStatuses = consumeActionStatusEffects({
    participant: caster,
    includeStatusIds: actionStatusSnapshotSet,
  })

  for (const entry of expiredActionStatuses) {
    context.appendSystemLog(
      `${entry.participant.name} 的状态 ${entry.statusEffect.name} 已结束（行动次数耗尽）。`,
      createHiddenStatusLogMeta(entry.statusEffect),
    )
    applyStatusOnExpireTrigger({
      participant: entry.participant,
      statusEffect: entry.statusEffect,
      reason: entry.reason,
      appendSystemLog: context.appendSystemLog,
      hasQueuedDefeatForTarget: context.hasQueuedDefeatForTarget,
      enqueueDefeatEvent: ({ participant, statusEffect, reason }) => {
        context.enqueueEvent(
          context.createEvent('Defeat', statusEffect.sourceCharacterId, [participant.id], undefined, {
            trigger: 'status_on_expire',
            statusEffectId: statusEffect.id,
            reason,
          }),
        )
      },
    })
    emitStatusExpiredHook(sourceEvent, context, entry.participant, entry.statusEffect, entry.reason)
  }

  const expiredEnemyActionStatuses = consumeEnemyActionStatusEffects({
    participants: context.participants,
    actor: caster,
  })

  for (const entry of expiredEnemyActionStatuses) {
    context.appendSystemLog(
      `${entry.participant.name} 的状态 ${entry.statusEffect.name} 已结束（敌方行动次数耗尽）。`,
      createHiddenStatusLogMeta(entry.statusEffect),
    )
    applyStatusOnExpireTrigger({
      participant: entry.participant,
      statusEffect: entry.statusEffect,
      reason: entry.reason,
      appendSystemLog: context.appendSystemLog,
      hasQueuedDefeatForTarget: context.hasQueuedDefeatForTarget,
      enqueueDefeatEvent: ({ participant, statusEffect, reason }) => {
        context.enqueueEvent(
          context.createEvent('Defeat', statusEffect.sourceCharacterId, [participant.id], undefined, {
            trigger: 'status_on_expire',
            statusEffectId: statusEffect.id,
            reason,
          }),
        )
      },
    })
    emitStatusExpiredHook(sourceEvent, context, entry.participant, entry.statusEffect, entry.reason)
  }

  recomputeParticipantsComputedStats(
    context.participants,
    context.getFieldState(),
    context.getSettingValue,
  )
}

export function finalizeCastSession(
  sourceEvent: BattleEvent,
  context: BattleEventHandlerContext,
  castSessionId: string,
): void {
  const session = context.getCastSession(castSessionId)

  if (!session) {
    return
  }

  const caster = context.getParticipantById(session.casterId)

  if (!caster || caster.isDefeated) {
    context.completeCastSession(castSessionId)
    return
  }

  const castMode: CastMode = session.castMode ?? 'normal'
  const skill = caster.skillList.find((item) => item.id === session.skillId)
    ?? (castMode === 'entryPassive' ? getSkillById(session.skillId) : null)

  if (!skill) {
    context.completeCastSession(castSessionId)
    return
  }

  if (castMode === 'entryPassive') {
    context.appendSystemLog(
      `${caster.name} 开场被动施放 ${skill.name} 完成。`,
    )

    context.completeCastSession(castSessionId)
    return
  }

  applyCastCompletion(sourceEvent, context, caster, skill, session.actionStatusSnapshot)

  const summary = buildCastAggregateSummary(session.orderedResults)

  context.emitHook('onCastComplete', sourceEvent, {
    castMode,
    castSessionId,
    casterId: caster.id,
    skillId: skill.id,
    summary,
  })

  tryApplyEscapeConclusion(context, caster, skill, summary)
  context.appendSystemLog(
    `${caster.name} 释放 ${skill.name} 完成：后摇 ${skill.recoveryTick} tick，冷却 ${skill.cooldownTick} tick。`,
  )

  context.completeCastSession(castSessionId)
}

export function enqueueNextSkillEffectStep(context: BattleEventHandlerContext, castSessionId: string): void {
  const session = context.getCastSession(castSessionId)

  if (!session) {
    return
  }

  context.enqueueEvent(
    context.createEvent('SkillEffectStep', session.casterId, session.targetIds, session.skillId, {
      castSessionId,
      stepIndex: session.stepIndex,
    }),
  )
}

export function advanceCastSessionByResolvedResult(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  castSessionId: string,
  result: SkillEffectResolvedResult,
  continueOnFail: boolean,
): void {
  const session = context.appendCastSessionEffectResult(castSessionId, result)

  if (!session) {
    return
  }

  const shouldContinue = result.success || continueOnFail

  if (!shouldContinue) {
    finalizeCastSession(event, context, castSessionId)
    return
  }

  const advancedSession = context.advanceCastSessionStep(castSessionId)

  if (!advancedSession) {
    return
  }

  if (advancedSession.stepIndex >= advancedSession.totalStepCount) {
    finalizeCastSession(event, context, castSessionId)
    return
  }

  enqueueNextSkillEffectStep(context, castSessionId)
}

export function completeCurrentStep(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  castSessionId: string,
  effect: SkillEffect,
  result: SkillEffectResolvedResult,
): void {
  advanceCastSessionByResolvedResult(
    event,
    context,
    castSessionId,
    result,
    effect.continueOnFail === true,
  )
}
