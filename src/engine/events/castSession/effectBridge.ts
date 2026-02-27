import type {
  BattleEvent,
  EffectAcceptedResult,
  SkillEffect,
  SkillEffectPerTargetResult,
  SkillEffectResolvedResult,
} from '../../../domain/battle/types'
import type { BattleEventHandlerContext } from '../types'
import { advanceCastSessionByResolvedResult } from '../skillEffects/castFinalize'
import {
  createDamageResolvedResult,
  createHealResolvedResult,
  createInterruptResolvedResult,
} from '../skillEffects/resultFactory'

export interface CastSessionEffectPayload {
  castSessionId: string
  effectId: string
  effectType: SkillEffect['type']
  continueOnFail: boolean
}

function ensureAcceptedResult(
  context: BattleEventHandlerContext,
  castSessionId: string,
  effectId: string,
  effectType: SkillEffect['type'],
): EffectAcceptedResult | null {
  const session = context.getCastSession(castSessionId)

  if (!session) {
    return null
  }

  const currentResult = session.resultsByEffectId[effectId]

  if (currentResult?.stage === 'accepted') {
    return currentResult
  }

  const acceptedResult: EffectAcceptedResult = {
    stage: 'accepted',
    effectId,
    type: effectType,
    success: true,
    data: {
      perTarget: [],
    },
  }

  context.appendCastSessionEffectResult(castSessionId, acceptedResult)

  return acceptedResult
}

function createResolvedResultFromAcceptedPerTarget(
  effectType: CastSessionEffectPayload['effectType'],
  effectId: string,
  perTarget: SkillEffectPerTargetResult[],
  options: {
    forceFail?: boolean
  } = {},
): SkillEffectResolvedResult {
  const damagePerTarget = perTarget as SkillEffectPerTargetResult<{ damage: number }>[]
  const healPerTarget = perTarget as SkillEffectPerTargetResult<{ heal: number }>[]
  const interruptPerTarget = perTarget as SkillEffectPerTargetResult<{ interrupted: boolean }>[]

  if (effectType === 'damage') {
    return createDamageResolvedResult(effectId, damagePerTarget, options.forceFail ? false : true)
  }

  if (effectType === 'heal') {
    return createHealResolvedResult(effectId, healPerTarget)
  }

  return createInterruptResolvedResult(effectId, interruptPerTarget)
}

export function readCastSessionEffectPayload(payload: Record<string, unknown> | undefined): CastSessionEffectPayload | null {
  const castSessionId = typeof payload?.castSessionId === 'string' ? payload.castSessionId : null
  const effectId = typeof payload?.effectId === 'string' ? payload.effectId : null
  const effectType = payload?.effectType

  if (!castSessionId || !effectId || typeof effectType !== 'string') {
    return null
  }

  if (effectType !== 'damage' && effectType !== 'heal' && effectType !== 'interrupt') {
    return null
  }

  return {
    castSessionId,
    effectId,
    effectType,
    continueOnFail: payload?.continueOnFail === true,
  }
}

export function resolvePendingCastSessionEffectTarget(
  event: BattleEvent,
  context: BattleEventHandlerContext,
  payload: CastSessionEffectPayload,
  targetResult: SkillEffectPerTargetResult,
): void {
  const session = context.getCastSession(payload.castSessionId)

  if (!session || session.status !== 'waiting' || session.waitingEffectId !== payload.effectId) {
    return
  }

  const acceptedResult = ensureAcceptedResult(context, payload.castSessionId, payload.effectId, payload.effectType)

  if (!acceptedResult) {
    return
  }

  const acceptedData = typeof acceptedResult.data === 'object' && acceptedResult.data !== null
    ? acceptedResult.data as Record<string, unknown>
    : {}
  const perTarget = Array.isArray(acceptedData.perTarget)
    ? acceptedData.perTarget as SkillEffectPerTargetResult[]
    : []

  if (!perTarget.some((entry) => entry.targetId === targetResult.targetId)) {
    perTarget.push(targetResult)
  }

  acceptedResult.data = {
    ...acceptedData,
    perTarget,
  }

  context.markCastSessionTargetResolved(payload.castSessionId, payload.effectId, targetResult.targetId)

  const updatedSession = context.getCastSession(payload.castSessionId)

  if (!updatedSession || updatedSession.status !== 'waiting') {
    return
  }

  const waitingTargetIds = updatedSession.waitingTargetIds ?? []
  const resolvedTargetIds = updatedSession.waitingResolvedTargetIds ?? []

  if (waitingTargetIds.length === 0 || resolvedTargetIds.length < waitingTargetIds.length) {
    return
  }

  const shouldBlockFollowingEffects = payload.effectType === 'damage'
    && context.getSettingValue('mod.dodgeAndCrit.evadeBlocksFollowingEffects') === true
    && perTarget.some((entry) => !entry.success && entry.error?.code === 'evaded')
  const resolvedResult = createResolvedResultFromAcceptedPerTarget(payload.effectType, payload.effectId, perTarget, {
    forceFail: shouldBlockFollowingEffects,
  })
  advanceCastSessionByResolvedResult(
    event,
    context,
    payload.castSessionId,
    resolvedResult,
    payload.continueOnFail,
  )
}
