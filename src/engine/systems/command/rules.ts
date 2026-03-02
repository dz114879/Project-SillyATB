import { resolveStatusControlFailure } from '../statusSystem'
import { validateCooldown, validateResourceCost } from './costAndCooldown'
import { getSkillById } from './lookup'
import { resolveTargetsByType, validateSkillRange } from './targeting'
import type { CommandValidationFailure, CommandValidationRule } from './types'

function createCasterNotFoundFailure(casterId: number): CommandValidationFailure {
  return {
    code: 'caster_not_found',
    reason: `未找到施法者 ${casterId}`,
  }
}

export const validateCasterAvailabilityRule: CommandValidationRule = (context) => {
  if (!context.caster) {
    return createCasterNotFoundFailure(context.command.casterId)
  }

  if (context.caster.isDefeated) {
    return {
      code: 'caster_defeated',
      reason: `${context.caster.name} 已退场。`,
    }
  }

  return null
}

export const validateCasterChargeStateRule: CommandValidationRule = (context) => {
  if (!context.caster) {
    return createCasterNotFoundFailure(context.command.casterId)
  }

  if (context.caster.chargeState !== 'ready') {
    return {
      code: 'invalid_state',
      reason: `当前状态 ${context.caster.chargeState}，无法开始施放。`,
    }
  }

  return null
}

export const validateSkillAndCooldownRule: CommandValidationRule = (context) => {
  if (!context.caster) {
    return createCasterNotFoundFailure(context.command.casterId)
  }

  const skill = getSkillById(context.caster, context.command.skillId)

  if (!skill) {
    return {
      code: 'skill_not_found',
      reason: `${context.caster.name} 未学习技能 ${context.command.skillId}`,
    }
  }

  context.skill = skill

  return validateCooldown(context.caster, skill)
}

export const validateResourceRule: CommandValidationRule = (context) => {
  if (!context.caster || !context.skill) {
    return {
      code: 'skill_not_found',
      reason: '技能信息缺失。',
    }
  }

  return validateResourceCost(context.caster, context.skill)
}

export const validateStatusControlRule: CommandValidationRule = (context) => {
  if (!context.caster || !context.skill) {
    return {
      code: 'skill_not_found',
      reason: '技能信息缺失。',
    }
  }

  return resolveStatusControlFailure(
    context.caster,
    context.skill,
    context.fieldState,
    context.getSettingValue,
  )
}

export const validateTargetsRule: CommandValidationRule = (context) => {
  if (!context.caster || !context.skill) {
    return {
      code: 'skill_not_found',
      reason: '技能信息缺失。',
    }
  }

  const targetResult = resolveTargetsByType(
    context.participants,
    context.caster,
    context.skill.targetType,
    context.command.targetIds,
  )

  if (!targetResult.ok) {
    return {
      code: 'target_invalid',
      reason: targetResult.reason ?? '目标不合法。',
    }
  }

  context.targets = targetResult.targets

  return null
}

export const validateRangeRule: CommandValidationRule = (context) => {
  if (!context.caster || !context.skill) {
    return {
      code: 'skill_not_found',
      reason: '技能信息缺失。',
    }
  }

  return validateSkillRange(context.caster, context.skill, context.targets)
}

export const COMMAND_VALIDATION_RULES: readonly CommandValidationRule[] = [
  validateCasterAvailabilityRule,
  validateCasterChargeStateRule,
  validateSkillAndCooldownRule,
  validateResourceRule,
  validateStatusControlRule,
  validateTargetsRule,
  validateRangeRule,
]
