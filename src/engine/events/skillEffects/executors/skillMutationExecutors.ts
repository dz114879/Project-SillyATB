import { getSkillById } from '../../../../data/registry'
import { interruptCharacterCasting } from '../interruptUtils'
import {
  createEffectFailureResult,
  createEffectResultError,
  createForgetSkillResolvedResult,
  createLearnSkillResolvedResult,
} from '../resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from './types'
import { resolveEffectSkillId } from './shared'

export const executeLearnSkillEffect: EffectExecutor = (payload) => {
  const {
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  const skillId = resolveEffectSkillId(effect, runtimePayload)

  if (!skillId) {
    return {
      kind: 'resolved',
      result: createEffectFailureResult(
        effect,
        createEffectResultError('missing_skill_id', `技能效果 ${effect.id} 缺少 skillId。`),
      ),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  const skillTemplate = getSkillById(skillId)

  if (!skillTemplate) {
    return {
      kind: 'resolved',
      result: createEffectFailureResult(
        effect,
        createEffectResultError('skill_template_not_found', `未找到公共技能 ${skillId}。`),
      ),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  const skillTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget = skillTargets.map((targetId) => {
    const targetSkillTemplate = getSkillById(skillId)
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      return {
        targetId,
        success: false as const,
        error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
      }
    }

    if (!targetSkillTemplate || target.skillList.some((skill) => skill.id === skillTemplate.id)) {
      return {
        targetId: target.id,
        success: false as const,
        error: createEffectResultError(
          targetSkillTemplate ? 'skill_already_learned' : 'skill_template_not_found',
          !targetSkillTemplate
            ? `未找到公共技能 ${skillId}。`
            : `${target.name} 已学会技能 ${skillTemplate.name}。`,
        ),
      }
    }

    target.skillList.push(targetSkillTemplate)
    context.appendSystemLog(`${target.name} 学会了技能 ${targetSkillTemplate.name}。`)

    return {
      targetId: target.id,
      success: true as const,
      data: {
        skillId: targetSkillTemplate.id,
        skillName: targetSkillTemplate.name,
      },
    }
  })

  return {
    kind: 'resolved',
    result: createLearnSkillResolvedResult(effect.id, perTarget),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

export const executeForgetSkillEffect: EffectExecutor = (payload) => {
  const {
    event,
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  const skillId = resolveEffectSkillId(effect, runtimePayload)

  if (!skillId) {
    return {
      kind: 'resolved',
      result: createEffectFailureResult(
        effect,
        createEffectResultError('missing_skill_id', `技能效果 ${effect.id} 缺少 skillId。`),
      ),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  const skillTargets = targetIds.length > 0 ? targetIds : [caster.id]
  const perTarget = skillTargets.map((targetId) => {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      return {
        targetId,
        success: false as const,
        error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
      }
    }

    const forgottenIndex = target.skillList.findIndex((skill) => skill.id === skillId)

    if (forgottenIndex < 0) {
      return {
        targetId: target.id,
        success: false as const,
        error: createEffectResultError('skill_not_learned', `${target.name} 未学会技能 ${skillId}。`),
      }
    }

    const [forgottenSkill] = target.skillList.splice(forgottenIndex, 1)
    context.appendSystemLog(`${target.name} 遗忘了技能 ${forgottenSkill.name}。`)
    const shouldInterrupt = target.chargeState === 'casting' && target.currentCommand?.skillId === skillId
    const interruptResult = shouldInterrupt
      ? interruptCharacterCasting({
        sourceEvent: event,
        context,
        target,
        reason: `遗忘技能 ${forgottenSkill.name}`,
        interruptedSkillName: forgottenSkill.name,
      })
      : null

    const interrupted = interruptResult?.success ?? false

    return {
      targetId: target.id,
      success: true as const,
      data: {
        skillId: forgottenSkill.id,
        skillName: forgottenSkill.name,
        interrupted,
      },
    }
  })

  return {
    kind: 'resolved',
    result: createForgetSkillResolvedResult(effect.id, perTarget),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}
