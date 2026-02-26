import { createInterruptResolvedResult } from '../resultFactory'
import { startWaitingEffect } from '../../handlers/skillEffect/shared'
import {
  createStepResolvedMetadata,
  createStepWaitingMetadata,
  type EffectExecutor,
} from './types'

export const queueInterruptEffect: EffectExecutor = (payload) => {
  const {
    context,
    session,
    caster,
    skill,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  if (targetIds.length === 0) {
    return {
      kind: 'resolved',
      result: createInterruptResolvedResult(effect.id, []),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  startWaitingEffect(context, session.id, effect, targetIds)

  const reason = typeof runtimePayload.reason === 'string' ? runtimePayload.reason : '技能中断效果'
  context.enqueueEvent(
    context.createEvent('Interrupt', caster.id, targetIds, skill.id, {
      castSessionId: session.id,
      effectId: effect.id,
      effectType: effect.type,
      continueOnFail: effect.continueOnFail === true,
      reason,
    }),
  )

  return {
    kind: 'waiting',
    metadata: createStepWaitingMetadata(session.stepIndex, effect.id),
  }
}
