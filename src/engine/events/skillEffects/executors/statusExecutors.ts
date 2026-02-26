import {
  executeApplyStatusEffect,
  executeDispelStatusEffect,
  executeRemoveStatusEffect,
} from '../statusExecutors'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from './types'

export const executeApplyStatusEffectExecutor: EffectExecutor = (payload) => {
  const {
    event,
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  const result = executeApplyStatusEffect(event, context, caster, effect, runtimePayload, targetIds)

  return {
    kind: 'resolved',
    result,
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

export const executeRemoveStatusEffectExecutor: EffectExecutor = (payload) => {
  const {
    event,
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  const result = executeRemoveStatusEffect(event, context, caster, effect, runtimePayload, targetIds)

  return {
    kind: 'resolved',
    result,
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

export const executeDispelStatusEffectExecutor: EffectExecutor = (payload) => {
  const {
    event,
    context,
    session,
    caster,
    effect,
    targetIds,
  } = payload

  const result = executeDispelStatusEffect(event, context, caster, effect, targetIds)

  return {
    kind: 'resolved',
    result,
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}
