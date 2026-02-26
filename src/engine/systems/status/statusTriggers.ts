import type { StatusEffect, StatusExpireReason, StatusOnExpireTrigger } from '../../../domain/battle/types'
import type {
  ApplyStatusOnExpireTriggerContext,
  ApplyStatusOnExpireTriggerResult,
} from './statusTypes'
import { getStatusEffectStackCount } from './statusShared'
import { createHiddenStatusLogMeta } from '../../logMeta'

export function resolveStatusOnExpireTrigger(
  statusEffect: StatusEffect,
  reason: StatusExpireReason,
): StatusOnExpireTrigger | null {
  const onExpireTrigger = statusEffect.triggers?.onExpire

  if (!onExpireTrigger) {
    return null
  }

  if (!onExpireTrigger.onlyReasons || onExpireTrigger.onlyReasons.length === 0) {
    return onExpireTrigger
  }

  if (!onExpireTrigger.onlyReasons.includes(reason)) {
    return null
  }

  return onExpireTrigger
}

export function applyStatusOnExpireTrigger(
  context: ApplyStatusOnExpireTriggerContext,
): ApplyStatusOnExpireTriggerResult {
  const trigger = resolveStatusOnExpireTrigger(context.statusEffect, context.reason)

  if (!trigger) {
    return {
      trigger: null,
      value: 0,
      queuedDefeat: false,
    }
  }

  const stackCount = Math.max(1, getStatusEffectStackCount(context.statusEffect))
  const triggerValue = Math.max(0, Math.round(trigger.value * stackCount))

  if (triggerValue <= 0) {
    return {
      trigger,
      value: 0,
      queuedDefeat: false,
    }
  }

  if (trigger.type === 'damage') {
    context.participant.HP = Math.max(0, context.participant.HP - triggerValue)
    context.appendSystemLog(
      `${context.participant.name} 的状态 ${context.statusEffect.name} 过期触发伤害 ${triggerValue}（${context.participant.HP}/${context.participant.computedStats.maxHP}）。`,
      createHiddenStatusLogMeta(context.statusEffect),
    )

    const enqueueDefeatEvent = context.enqueueDefeatEvent
    const shouldQueueDefeat =
      context.participant.HP <= 0
      && !context.participant.isDefeated
      && !context.hasQueuedDefeatForTarget(context.participant.id)
      && typeof enqueueDefeatEvent === 'function'

    if (shouldQueueDefeat) {
      enqueueDefeatEvent({
        participant: context.participant,
        statusEffect: context.statusEffect,
        reason: context.reason,
      })
    }

    return {
      trigger,
      value: triggerValue,
      queuedDefeat: shouldQueueDefeat,
    }
  }

  context.participant.HP = Math.min(context.participant.computedStats.maxHP, context.participant.HP + triggerValue)
  context.appendSystemLog(
    `${context.participant.name} 的状态 ${context.statusEffect.name} 过期触发治疗 ${triggerValue}（${context.participant.HP}/${context.participant.computedStats.maxHP}）。`,
    createHiddenStatusLogMeta(context.statusEffect),
  )

  return {
    trigger,
    value: triggerValue,
    queuedDefeat: false,
  }
}
