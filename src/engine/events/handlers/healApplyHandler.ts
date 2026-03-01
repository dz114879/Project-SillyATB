import {
  calcHealV2,
  readNumericPayload,
  readStringPayload,
} from '../../systems/skillSystem'
import type { BattleEventHandler } from '../types'
import {
  readCastSessionEffectPayload,
  resolvePendingCastSessionEffectTarget,
} from '../castSession/effectBridge'
import {
  collectStatusDirectEffectMultiplier,
  resolveEventEffectiveTags,
} from '../../systems/status/statusEventModifiers'

export const handleHealApplyEvent: BattleEventHandler = (event, context) => {
  const castSessionPayload = readCastSessionEffectPayload(event.payload)
  const healer = context.getParticipantById(event.actorId)
  const targetId = event.targetIds[0]

  if (!healer || healer.isDefeated || typeof targetId !== 'number') {
    if (castSessionPayload) {
      context.cancelCastSession(castSessionPayload.castSessionId, 'caster_not_available')
    }

    return {
      metadata: {
        skipped: 'invalid_heal_event',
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
          detail: `目标 ${targetId} 当前不可用，治疗未生效。`,
        },
      })
    }

    return {
      metadata: {
        skipped: 'target_not_available',
      },
    }
  }

  const configuredBasePower = readNumericPayload(event.payload, 'basePower', 0)
  const compatibleBasePower = readNumericPayload(event.payload, 'power', configuredBasePower)
  const scalingFormula = readStringPayload(event.payload, 'scalingFormula')
  const effectiveTags = resolveEventEffectiveTags(event, context.participants)
  const outgoingMultiplier = collectStatusDirectEffectMultiplier({
    participant: healer,
    affect: 'heal',
    appliesTo: 'outgoing',
    effectiveTags,
    fieldState: context.getFieldState(),
    getSettingValue: context.getSettingValue,
  })
  const incomingMultiplier = collectStatusDirectEffectMultiplier({
    participant: target,
    affect: 'heal',
    appliesTo: 'incoming',
    effectiveTags,
    fieldState: context.getFieldState(),
    getSettingValue: context.getSettingValue,
  })
  const healResult = calcHealV2({
    healer,
    target,
    basePower: compatibleBasePower,
    scalingFormula: scalingFormula ?? undefined,
    outgoingMultiplier,
    incomingMultiplier,
  })
  const amount = healResult.final

  target.HP = Math.min(target.computedStats.maxHP, target.HP + amount)
  context.appendSystemLog(`${healer.name} 为 ${target.name} 回复 ${amount} 点生命（${target.HP}/${target.computedStats.maxHP}）。`)

  if (castSessionPayload) {
    resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
      targetId: target.id,
      success: true,
      amount,
      data: {
        heal: amount,
        stages: {
          base: healResult.base,
          m1: healResult.m1,
          m2: healResult.m2,
          m4: healResult.m4,
          final: healResult.final,
          formulaFallback: healResult.formulaFallback,
          formulaError: healResult.formulaError,
        },
      },
    })
  }

  return {
    metadata: {
      heal: amount,
      targetId: target.id,
      stages: {
        base: healResult.base,
        m1: healResult.m1,
        m2: healResult.m2,
        m4: healResult.m4,
        final: healResult.final,
        formula: scalingFormula,
        formulaFallback: healResult.formulaFallback,
        formulaError: healResult.formulaError,
      },
      effectiveTags,
    },
  }
}
