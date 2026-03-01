import { getCharacterById } from './lookup'
import {
  COMMAND_VALIDATION_RULES,
  validateCasterChargeStateRule,
} from './rules'
import type {
  CommandValidationExecutionContext,
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from './types'

export function validateCommand(
  context: ValidateCommandContext,
  options: ValidateCommandOptions = {},
): CommandValidationResult {
  const executionContext: CommandValidationExecutionContext = {
    participants: context.participants,
    command: context.command,
    caster: getCharacterById(context.participants, context.command.casterId),
    skill: null,
    targets: [],
    fieldState: context.fieldState,
    getSettingValue: context.getSettingValue,
  }

  const validationRules = options.ignoreChargeState
    ? COMMAND_VALIDATION_RULES.filter((rule) => rule !== validateCasterChargeStateRule)
    : COMMAND_VALIDATION_RULES

  for (const rule of validationRules) {
    const failure = rule(executionContext)

    if (!failure) {
      continue
    }

    return {
      code: failure.code,
      ok: false,
      reason: failure.reason,
      caster: executionContext.caster ?? undefined,
      skill: executionContext.skill ?? undefined,
      targets: executionContext.targets,
    }
  }

  if (!executionContext.caster || !executionContext.skill) {
    return {
      code: 'skill_not_found',
      ok: false,
      reason: '校验结果不完整。',
    }
  }

  const modFailure = options.evaluateModCommandRules?.(executionContext) ?? null

  if (modFailure) {
    return {
      code: modFailure.code,
      ok: false,
      reason: modFailure.reason,
      caster: executionContext.caster,
      skill: executionContext.skill,
      targets: executionContext.targets,
    }
  }

  return {
    code: 'ok',
    ok: true,
    caster: executionContext.caster,
    skill: executionContext.skill,
    targets: executionContext.targets,
  }
}
