import {
  clampGauge,
  syncChargeStateAfterActionGaugeChange,
} from '../../../systems/gaugeSystem'
import {
  createAdjustActionGaugeResolvedResult,
  createAdjustMoveGaugeResolvedResult,
  createEffectResultError,
} from '../resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from './types'
import { resolveGaugeDelta } from './shared'

export const executeAdjustActionGaugeEffect: EffectExecutor = (payload) => {
  const {
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload
  const delta = resolveGaugeDelta(effect, runtimePayload)
  const gaugeTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget = gaugeTargets.map((targetId) => {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      return {
        targetId,
        success: false as const,
        error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
      }
    }

    const beforeGauge = target.actionGauge
    const beforeChargeState = target.chargeState
    target.actionGauge = clampGauge(target.actionGauge + delta)
    const syncResult = syncChargeStateAfterActionGaugeChange(target)

    return {
      targetId: target.id,
      success: true as const,
      amount: target.actionGauge - beforeGauge,
      data: {
        requestedDelta: delta,
        appliedDelta: target.actionGauge - beforeGauge,
        beforeGauge,
        afterGauge: target.actionGauge,
        beforeChargeState,
        afterChargeState: syncResult.after,
      },
    }
  })

  return {
    kind: 'resolved' as const,
    result: createAdjustActionGaugeResolvedResult(effect.id, perTarget),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

export const executeAdjustMoveGaugeEffect: EffectExecutor = (payload) => {
  const {
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload
  const delta = resolveGaugeDelta(effect, runtimePayload)
  const gaugeTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget = gaugeTargets.map((targetId) => {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      return {
        targetId,
        success: false as const,
        error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
      }
    }

    const beforeGauge = target.moveGauge
    target.moveGauge = clampGauge(target.moveGauge + delta)

    return {
      targetId: target.id,
      success: true as const,
      amount: target.moveGauge - beforeGauge,
      data: {
        requestedDelta: delta,
        appliedDelta: target.moveGauge - beforeGauge,
        beforeGauge,
        afterGauge: target.moveGauge,
      },
    }
  })

  return {
    kind: 'resolved' as const,
    result: createAdjustMoveGaugeResolvedResult(effect.id, perTarget),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}
