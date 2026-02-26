import {
  completeCurrentStep,
  finalizeCastSession,
} from '../../skillEffects/castFinalize'
import { resolveEffectRuntimePayload } from '../../skillEffects/payloadResolver'
import {
  createEffectFailureResult,
  createEffectResultError,
} from '../../skillEffects/resultFactory'
import { dispatchSkillEffectExecution } from '../../skillEffects/executors/dispatch'
import type { BattleEventHandler } from '../../types'
import { runSkillEffectStepGuards } from './stepGuards'

export const handleSkillEffectStepEvent: BattleEventHandler = (event, context) => {
  const guardResult = runSkillEffectStepGuards(event, context)

  if (!guardResult.ok) {
    return guardResult.result
  }

  const {
    session,
    caster,
    skill,
  } = guardResult
  const effectIndex = session.stepIndex % skill.effects.length
  const effect = skill.effects[effectIndex]

  if (!effect) {
    const failureResult = createEffectFailureResult(
      {
        id: `missing_effect_${session.stepIndex}`,
        type: 'move',
        eventType: 'SkillEffectStep',
      },
      createEffectResultError('effect_not_found', `步骤 ${session.stepIndex} 未找到 effect。`),
    )

    context.appendCastSessionEffectResult(session.id, failureResult)
    finalizeCastSession(event, context, session.id)

    return {
      metadata: {
        error: 'effect_not_found',
      },
    }
  }

  const resolvedPayload = resolveEffectRuntimePayload(effect, session.resultsByEffectId)

  if (resolvedPayload.error) {
    const result = createEffectFailureResult(effect, resolvedPayload.error)
    completeCurrentStep(event, context, session.id, effect, result)

    return {
      metadata: {
        error: resolvedPayload.error.code,
      },
    }
  }

  const runtimePayload = resolvedPayload.payload
  const targetIds = [...session.targetIds]
  const executionOutcome = dispatchSkillEffectExecution({
    event,
    context,
    session,
    caster,
    skill,
    effect,
    runtimePayload,
    targetIds,
  })

  if (executionOutcome.kind === 'waiting') {
    return {
      metadata: executionOutcome.metadata,
    }
  }

  completeCurrentStep(event, context, session.id, effect, executionOutcome.result)

  return {
    metadata: executionOutcome.metadata,
  }
}
