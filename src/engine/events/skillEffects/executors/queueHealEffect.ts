import { readNumberPayload } from '../payloadResolver'
import { createHealResolvedResult } from '../resultFactory'
import { startWaitingEffect } from '../../handlers/skillEffect/shared'
import {
  createStepResolvedMetadata,
  createStepWaitingMetadata,
  type EffectExecutor,
} from './types'
import {
  resolveEffectTags,
  resolveScalingFormula,
} from './shared'

export const queueHealEffect: EffectExecutor = (payload) => {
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
      result: createHealResolvedResult(effect.id, []),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  startWaitingEffect(context, session.id, effect, targetIds)

  const basePower = readNumberPayload(runtimePayload, 'basePower', effect.basePower ?? effect.power ?? 0)
  const power = readNumberPayload(runtimePayload, 'power', effect.power ?? effect.basePower ?? basePower)
  const effectiveTags = resolveEffectTags(effect, runtimePayload, skill.tags)

  for (const targetId of targetIds) {
    context.enqueueEvent(
      context.createEvent('HealApply', caster.id, [targetId], skill.id, {
        castSessionId: session.id,
        effectId: effect.id,
        effectType: effect.type,
        continueOnFail: effect.continueOnFail === true,
        basePower,
        power,
        scalingFormula: resolveScalingFormula(effect, runtimePayload),
        effectiveTags,
      }),
    )
  }

  return {
    kind: 'waiting',
    metadata: createStepWaitingMetadata(session.stepIndex, effect.id),
  }
}
