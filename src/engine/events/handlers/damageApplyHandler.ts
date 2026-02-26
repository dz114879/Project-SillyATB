import {
  calcDamageV2,
  readNumericPayload,
  readStringPayload,
} from '../../systems/skillSystem'
import type { InterruptMode } from '../../../domain/settings/types'
import { getStatusEffectStackCount } from '../../systems/statusSystem'
import type { BattleEventHandler } from '../types'
import { createHiddenStatusLogMeta } from '../../logMeta'
import {
  readCastSessionEffectPayload,
  resolvePendingCastSessionEffectTarget,
} from '../castSession/effectBridge'
import {
  collectStatusDirectEffectMultiplier,
  resolveEventEffectiveTags,
} from '../../systems/status/statusEventModifiers'

function resolveInterruptMode(value: unknown): InterruptMode {
  if (value === 'none') {
    return 'none'
  }

  if (value === 'poise') {
    return 'poise'
  }

  return 'anyDamage'
}

export const handleDamageApplyEvent: BattleEventHandler = (event, context) => {
  const castSessionPayload = readCastSessionEffectPayload(event.payload)
  const attacker = context.getParticipantById(event.actorId)
  const targetId = event.targetIds[0]

  if (!attacker || attacker.isDefeated || typeof targetId !== 'number') {
    if (castSessionPayload) {
      context.cancelCastSession(castSessionPayload.castSessionId, 'caster_not_available')
    }

    return {
      metadata: {
        skipped: 'invalid_damage_event',
      },
    }
  }

  const target = context.getParticipantById(targetId)

  if (!target || target.isDefeated) {
    if (castSessionPayload) {
      resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
        targetId,
        success: false,
        error: {
          code: 'target_not_available',
          detail: `目标 ${targetId} 当前不可用，伤害未生效。`,
        },
      })
    }

    return {
      metadata: {
        skipped: 'target_not_available',
      },
    }
  }

  if (target.isInvincible) {
    context.appendSystemLog(`${target.name} 处于无敌状态，伤害被免疫。`)

    if (castSessionPayload) {
      resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
        targetId,
        success: false,
        error: {
          code: 'target_invincible',
          detail: `${target.name} 处于无敌状态。`,
        },
      })
    }

    return {
      metadata: {
        immune: true,
      },
    }
  }

  const configuredBasePower = readNumericPayload(event.payload, 'basePower', 0)
  const compatibleBasePower = readNumericPayload(event.payload, 'power', configuredBasePower)
  const scalingFormula = readStringPayload(event.payload, 'scalingFormula')
  const effectiveTags = resolveEventEffectiveTags(event, context.participants)
  const outgoingMultiplier = collectStatusDirectEffectMultiplier({
    participant: attacker,
    affect: 'damage',
    appliesTo: 'outgoing',
    effectiveTags,
  })
  const incomingMultiplier = collectStatusDirectEffectMultiplier({
    participant: target,
    affect: 'damage',
    appliesTo: 'incoming',
    effectiveTags,
  })
  const damageResult = calcDamageV2({
    attacker,
    defender: target,
    basePower: compatibleBasePower,
    scalingFormula: scalingFormula ?? undefined,
    outgoingMultiplier,
    incomingMultiplier,
  })
  const damage = damageResult.final

  target.HP = Math.max(0, target.HP - damage)

  context.appendSystemLog(`${attacker.name} 对 ${target.name} 造成 ${damage} 点伤害（${target.HP}/${target.computedStats.maxHP}）。`)

  context.emitHook('onAttackLanded', event, {
    attackerId: attacker.id,
    targetId: target.id,
    damage,
  })
  context.emitHook('onHitTaken', event, {
    attackerId: attacker.id,
    targetId: target.id,
    damage,
  })

  if (castSessionPayload) {
    resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
      targetId: target.id,
      success: true,
      amount: damage,
      data: {
        damage,
        stages: {
          base: damageResult.base,
          m1: damageResult.m1,
          m2: damageResult.m2,
          red: damageResult.red,
          m4: damageResult.m4,
          final: damageResult.final,
          formulaFallback: damageResult.formulaFallback,
          formulaError: damageResult.formulaError,
        },
      },
    })
  }

  const isReflectedHit = event.payload?.isReflected === true

  for (const statusEffect of target.statusEffects) {
    const reflectConfig = statusEffect.triggers?.onHit

    if (!reflectConfig || reflectConfig.type !== 'reflectDamage') {
      continue
    }

    if (isReflectedHit && reflectConfig.allowReflectChain !== true) {
      continue
    }

    const stackCount = Math.max(1, getStatusEffectStackCount(statusEffect))
    const reflectedDamage = Math.max(
      0,
      Math.round(((damage * reflectConfig.ratio) + (reflectConfig.flat ?? 0)) * stackCount),
    )

    if (reflectedDamage <= 0) {
      continue
    }

    context.enqueueEvent(
      context.createEvent('DamageApply', target.id, [attacker.id], undefined, {
        basePower: reflectedDamage,
        power: reflectedDamage,
        effectiveTags: statusEffect.tags,
        isReflected: true,
        sourceStatusEffectId: statusEffect.id,
      }),
    )
    context.appendSystemLog(
      `${target.name} 的状态 ${statusEffect.name} 触发反伤，对 ${attacker.name} 反弹 ${reflectedDamage} 点伤害。`,
      createHiddenStatusLogMeta(statusEffect),
    )
  }

  const interruptMode = resolveInterruptMode(
    context.getSettingValue('gameplay.interruptMode'),
  )

  if (target.chargeState === 'casting') {
    if (interruptMode === 'anyDamage') {
      context.enqueueEvent(
        context.createEvent('Interrupt', attacker.id, [target.id], event.skillId, {
          reason: '受到伤害',
        }),
      )
    }

    if (interruptMode === 'poise') {
      context.appendSystemLog('受击打断模式：poise（预留）尚未实现，当前按 none 处理。')
    }
  }

  if (target.HP <= 0 && !target.isDefeated && !context.hasQueuedDefeatForTarget(target.id)) {
    context.enqueueEvent(context.createEvent('Defeat', attacker.id, [target.id], event.skillId))
  }

  return {
    metadata: {
      damage,
      targetId: target.id,
      interruptMode,
      stages: {
        base: damageResult.base,
        m1: damageResult.m1,
        m2: damageResult.m2,
        red: damageResult.red,
        m4: damageResult.m4,
        final: damageResult.final,
        formula: scalingFormula,
        formulaFallback: damageResult.formulaFallback,
        formulaError: damageResult.formulaError,
      },
      effectiveTags,
    },
  }
}
