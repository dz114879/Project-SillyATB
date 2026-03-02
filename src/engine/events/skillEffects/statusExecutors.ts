import { getStatusEffectById } from '../../../data/registry'
import { matchTagsByRule } from '../../../domain/battle/tagMatch'
import type {
  BattleEvent,
  Character,
  SkillEffect,
  SkillEffectPerTargetFailure,
  SkillEffectPerTargetResult,
  SkillEffectResolvedResult,
  StatusEffect,
  StatusExpireReason,
} from '../../../domain/battle/types'
import { createHiddenStatusLogMeta } from '../../logMeta'
import {
  applyStatusEffect,
  applyStatusOnExpireTrigger,
  getStatusEffectStackCount,
  removeStatusEffectById,
  removeStatusEffectsByPredicate,
} from '../../systems/statusSystem'
import type { BattleEventHandlerContext } from '../types'
import {
  createApplyStatusResolvedResult,
  createDispelStatusResolvedResult,
  createEffectFailureResult,
  createEffectResultError,
  createRemoveStatusResolvedResult,
} from './resultFactory'

export function emitStatusExpiredHook(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  participant: Character,
  statusEffect: StatusEffect,
  reason: StatusExpireReason,
): void {
  context.emitHook('onStatusExpired', event, {
    targetId: participant.id,
    statusEffectId: statusEffect.id,
    statusName: statusEffect.name,
    reason,
  })
}

function resolveDispelPredicate(effect: SkillEffect): (statusEffect: StatusEffect) => boolean {
  const dispelMode = effect.dispel?.mode ?? 'all'

  if (dispelMode === 'byId') {
    const statusIds = [
      ...(effect.dispel?.statusEffectIds ?? []),
      ...(effect.statusEffectId ? [effect.statusEffectId] : []),
    ]

    return (statusEffect) => statusIds.includes(statusEffect.id)
  }

  if (dispelMode === 'byTags') {
    const tags = effect.dispel?.tags ?? []

    return (statusEffect) => {
      return matchTagsByRule(statusEffect.tags, {
        tags,
        matchMode: effect.dispel?.matchMode ?? 'any',
      })
    }
  }

  return () => true
}

function resolveDispelMaxCount(effect: SkillEffect): number | undefined {
  const maxCount = effect.dispel?.maxCount

  if (typeof maxCount !== 'number' || !Number.isFinite(maxCount)) {
    return undefined
  }

  return Math.max(1, Math.floor(maxCount))
}

function resolveTargetById(context: BattleEventHandlerContext, targetId: number): Character | null {
  const target = context.getParticipantById(targetId)

  if (!target || target.isDefeated) {
    return null
  }

  return target
}

function createTargetUnavailableResult(targetId: number): SkillEffectPerTargetFailure {
  return {
    targetId,
    success: false,
    error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
  }
}

export function executeApplyStatusEffect(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  caster: Character,
  effect: SkillEffect,
  runtimePayload: Record<string, unknown>,
  targetIds: number[],
): SkillEffectResolvedResult {
  const statusEffectId = typeof runtimePayload.statusEffectId === 'string'
    ? runtimePayload.statusEffectId
    : effect.statusEffectId

  if (!statusEffectId) {
    return createEffectFailureResult(
      effect,
      createEffectResultError('missing_status_effect_id', `技能效果 ${effect.id} 缺少 statusEffectId。`),
    )
  }

  const statusTemplate = getStatusEffectById(statusEffectId)

  if (!statusTemplate) {
    return createEffectFailureResult(
      effect,
      createEffectResultError('status_template_not_found', `未找到状态模板 ${statusEffectId}。`),
    )
  }

  const statusTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget: SkillEffectPerTargetResult<{
    statusEffectId: string
    statusName: string
    refreshed: boolean
    stacked: boolean
    stackCount: number
  }>[] = []

  for (const targetId of statusTargets) {
    const target = resolveTargetById(context, targetId)

    if (!target) {
      perTarget.push(createTargetUnavailableResult(targetId))
      continue
    }

    const applyResult = applyStatusEffect({
      target,
      statusEffect: statusTemplate,
      sourceCharacterId: caster.id,
      fieldState: context.getFieldState(),
      getSettingValue: context.getSettingValue,
    })

    if (applyResult.immune) {
      context.appendSystemLog(
        applyResult.immunityReason
          ?? `${target.name} 对状态 ${statusTemplate.name} 免疫（来源：${applyResult.immunitySourceStatus?.name ?? '未知'}）。`,
        createHiddenStatusLogMeta(statusTemplate, applyResult.immunitySourceStatus),
      )
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('status_immune', `${target.name} 对状态 ${statusTemplate.name} 免疫。`),
      })
      continue
    }

    if (!applyResult.applied || !applyResult.statusEffect) {
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('status_apply_failed', `${target.name} 未能获得状态 ${statusTemplate.name}。`),
      })
      continue
    }

    const stackCount = Math.max(1, getStatusEffectStackCount(applyResult.statusEffect))

    if (applyResult.refreshed) {
      context.appendSystemLog(
        applyResult.stacked
          ? `${target.name} 的状态 ${applyResult.statusEffect.name} 叠层至 ${stackCount}（持续刷新为 ${applyResult.statusEffect.duration}）。`
          : `${target.name} 的状态 ${applyResult.statusEffect.name} 达到上限，仅刷新持续时间至 ${applyResult.statusEffect.duration}。`,
        createHiddenStatusLogMeta(applyResult.statusEffect),
      )
    } else {
      context.appendSystemLog(
        `${target.name} 获得状态 ${applyResult.statusEffect.name}（层数 ${stackCount}，持续 ${applyResult.statusEffect.duration} ${applyResult.statusEffect.durationType}）。`,
        createHiddenStatusLogMeta(applyResult.statusEffect),
      )
    }

    context.emitHook('onStatusApplied', event, {
      targetId: target.id,
      statusEffectId: applyResult.statusEffect.id,
      statusName: applyResult.statusEffect.name,
      refreshed: applyResult.refreshed,
      stacked: applyResult.stacked,
      stackCount,
    })

    perTarget.push({
      targetId,
      success: true,
      data: {
        statusEffectId: applyResult.statusEffect.id,
        statusName: applyResult.statusEffect.name,
        refreshed: applyResult.refreshed,
        stacked: applyResult.stacked,
        stackCount,
      },
    })
  }

  return createApplyStatusResolvedResult(effect.id, perTarget)
}

export function executeRemoveStatusEffect(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  caster: Character,
  effect: SkillEffect,
  runtimePayload: Record<string, unknown>,
  targetIds: number[],
): SkillEffectResolvedResult {
  const statusEffectId = typeof runtimePayload.statusEffectId === 'string'
    ? runtimePayload.statusEffectId
    : effect.statusEffectId

  if (!statusEffectId) {
    return createEffectFailureResult(
      effect,
      createEffectResultError('missing_status_effect_id', `技能效果 ${effect.id} 缺少 statusEffectId。`),
    )
  }

  const statusTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget: SkillEffectPerTargetResult<{ removedStatusEffectId: string; removedStatusName: string }>[] = []

  for (const targetId of statusTargets) {
    const target = resolveTargetById(context, targetId)

    if (!target) {
      perTarget.push(createTargetUnavailableResult(targetId))
      continue
    }

    const removedStatus = removeStatusEffectById(target, statusEffectId)

    if (!removedStatus) {
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('status_not_found', `${target.name} 不存在状态 ${statusEffectId}。`),
      })
      continue
    }

    context.appendSystemLog(
      `${target.name} 的状态 ${removedStatus.name} 被移除。`,
      createHiddenStatusLogMeta(removedStatus),
    )
    applyStatusOnExpireTrigger({
      participant: target,
      statusEffect: removedStatus,
      reason: 'removed',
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
    emitStatusExpiredHook(event, context, target, removedStatus, 'removed')

    perTarget.push({
      targetId,
      success: true,
      data: {
        removedStatusEffectId: removedStatus.id,
        removedStatusName: removedStatus.name,
      },
    })
  }

  return createRemoveStatusResolvedResult(effect.id, perTarget)
}

export function executeDispelStatusEffect(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  caster: Character,
  effect: SkillEffect,
  targetIds: number[],
): SkillEffectResolvedResult {
  const statusTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const dispelPredicate = resolveDispelPredicate(effect)
  const dispelMaxCount = resolveDispelMaxCount(effect)
  const perTarget: SkillEffectPerTargetResult<{
    removedCount: number
    removedStatusEffectIds: string[]
    removedStatusNames: string[]
  }>[] = []

  for (const targetId of statusTargets) {
    const target = resolveTargetById(context, targetId)

    if (!target) {
      perTarget.push(createTargetUnavailableResult(targetId))
      continue
    }

    const removedStatuses = removeStatusEffectsByPredicate({
      participant: target,
      predicate: dispelPredicate,
      maxCount: dispelMaxCount,
    })

    if (removedStatuses.length === 0) {
      context.appendSystemLog(`${target.name} 未被驱散任何状态。`)
      perTarget.push({
        targetId,
        success: true,
        data: {
          removedCount: 0,
          removedStatusEffectIds: [],
          removedStatusNames: [],
        },
      })
      continue
    }

    for (const removedStatus of removedStatuses) {
      context.appendSystemLog(
        `${target.name} 的状态 ${removedStatus.name} 被驱散。`,
        createHiddenStatusLogMeta(removedStatus),
      )
      applyStatusOnExpireTrigger({
        participant: target,
        statusEffect: removedStatus,
        reason: 'removed',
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
      emitStatusExpiredHook(event, context, target, removedStatus, 'removed')
    }

    perTarget.push({
      targetId,
      success: true,
      data: {
        removedCount: removedStatuses.length,
        removedStatusEffectIds: removedStatuses.map((statusEffect) => statusEffect.id),
        removedStatusNames: removedStatuses.map((statusEffect) => statusEffect.name),
      },
    })
  }

  return createDispelStatusResolvedResult(effect.id, perTarget)
}
