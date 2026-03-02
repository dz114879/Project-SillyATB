import type { ModLogger } from '../logger'
import type {
  AttackOutcomeEvaluator,
  AttackOutcomeRuleRegistry,
} from '../registry/attackOutcomeRuleRegistry'

interface CreateModAttackOutcomeEvaluatorOptions {
  attackOutcomeRuleRegistry: AttackOutcomeRuleRegistry
  modLogger: ModLogger
}

export function createModAttackOutcomeEvaluator(
  options: CreateModAttackOutcomeEvaluatorOptions,
): AttackOutcomeEvaluator {
  return (payload) => {
    const entries = options.attackOutcomeRuleRegistry.listEntries()

    for (const entry of entries) {
      try {
        const result = entry.rule(payload)

        if (result != null) {
          return result
        }
      }
      catch (error) {
        const sourceLabel = entry.source
          ? `${entry.source.modId}@${entry.source.modVersion}`
          : 'unknown-source'

        options.modLogger.error(
          `执行 attack outcome rule "${entry.ruleId}" 失败（来源：${sourceLabel}），已自动跳过。`,
          error,
        )
        options.modLogger.system(`执行 attack outcome rule "${entry.ruleId}" 失败，已自动跳过。`)
      }
    }

    return null
  }
}
