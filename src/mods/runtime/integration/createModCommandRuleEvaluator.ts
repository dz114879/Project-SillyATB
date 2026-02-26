import type {
  CommandValidationExecutionContext,
  CommandValidationFailure,
} from '@/engine/systems/commandSystem'

import type { ModLogger } from '../logger'
import type {
  CommandRuleBlockResult,
  CommandRuleRegistry,
  ModCommandRuleResult,
} from '../registry/commandRuleRegistry'

export type ModCommandRuleEvaluator = (
  context: CommandValidationExecutionContext,
) => CommandValidationFailure | null

interface CreateModCommandRuleEvaluatorOptions {
  commandRuleRegistry: CommandRuleRegistry
  modLogger: ModLogger
}

function isCommandRuleBlockResult(result: ModCommandRuleResult): result is CommandRuleBlockResult {
  if (!result || typeof result !== 'object') {
    return false
  }

  return 'blocked' in result && result.blocked === true
}

function resolveCommandRuleBlockResult(
  result: ModCommandRuleResult,
): { blocked: boolean; reason?: string } {
  if (result === false) {
    return {
      blocked: true,
    }
  }

  if (isCommandRuleBlockResult(result)) {
    return {
      blocked: true,
      reason: typeof result.reason === 'string' ? result.reason : undefined,
    }
  }

  return {
    blocked: false,
  }
}

export function createModCommandRuleEvaluator(
  options: CreateModCommandRuleEvaluatorOptions,
): ModCommandRuleEvaluator {
  return (context) => {
    const entries = options.commandRuleRegistry.listEntries()

    for (const entry of entries) {
      try {
        const ruleResult = entry.rule({
          participants: context.participants,
          command: context.command,
          caster: context.caster,
          skill: context.skill,
          targets: context.targets,
        })

        const normalizedResult = resolveCommandRuleBlockResult(ruleResult)

        if (!normalizedResult.blocked) {
          continue
        }

        const reason = normalizedResult.reason?.trim() || `技能被 Mod 规则阻断（${entry.ruleId}）。`

        return {
          code: 'mod_rule_blocked',
          reason,
        }
      }
      catch (error) {
        const sourceLabel = entry.source
          ? `${entry.source.modId}@${entry.source.modVersion}`
          : 'unknown-source'

        options.modLogger.error(
          `执行 command rule "${entry.ruleId}" 失败（来源：${sourceLabel}），已自动跳过。`,
          error,
        )
        options.modLogger.system(`执行 command rule "${entry.ruleId}" 失败，已自动跳过。`)
      }
    }

    return null
  }
}
