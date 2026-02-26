import { readNumberPayload } from '@/engine/events/skillEffects/payloadResolver'
import {
  createCustomResolvedResult,
  createEffectResultError,
} from '@/engine/events/skillEffects/resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from '@/engine/events/skillEffects/executors/types'
import {
  clampGauge,
  syncChargeStateAfterActionGaugeChange,
} from '@/engine/systems/gaugeSystem'

export const DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID = 'demo.boostActionGauge'

const DEFAULT_DELTA = 25

function resolveDelta(runtimePayload: Record<string, unknown>): number {
  return Math.trunc(readNumberPayload(runtimePayload, 'delta', DEFAULT_DELTA))
}

export const executeDemoBoostActionGauge: EffectExecutor = (payload) => {
  const {
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload
  const delta = resolveDelta(runtimePayload)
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
    const appliedDelta = target.actionGauge - beforeGauge

    context.appendSystemLog(
      `${caster.name} 通过 ${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID} 影响 ${target.name}：行动槽 ${beforeGauge} -> ${target.actionGauge}（变化 ${appliedDelta}）。`,
    )

    return {
      targetId: target.id,
      success: true as const,
      amount: appliedDelta,
      data: {
        requestedDelta: delta,
        appliedDelta,
        beforeGauge,
        afterGauge: target.actionGauge,
        beforeChargeState,
        afterChargeState: syncResult.after,
      },
    }
  })

  const hasAnySuccess = perTarget.some((item) => item.success)
  const resultError = hasAnySuccess
    ? undefined
    : createEffectResultError(
      'target_not_available',
      `${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID} 未命中任何可用目标。`,
    )

  return {
    kind: 'resolved' as const,
    result: createCustomResolvedResult(effect.id, perTarget, hasAnySuccess, resultError, {
      executorId: DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
      requestedDelta: delta,
    }),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id, {
      customExecutorId: DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
    }),
  }
}
