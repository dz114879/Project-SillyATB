import type {
  BattleEvent,
  Character,
  Skill,
  SkillEffect,
} from '@/domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'

import type { RegistrySourceMeta } from './customEffectExecutorRegistry'

export interface AttackOutcomePayload {
  event: BattleEvent
  participants: Character[]
  attacker: Character
  target: Character
  skill: Skill | null
  effect?: SkillEffect | null
  hitRateBonus?: number
  forceHit?: boolean
  getSettingValue: (settingId: string) => BattleSettingValue | undefined
}

export interface AttackOutcomeResult {
  evaded?: boolean
  critical?: boolean
  outgoingMultiplier?: number
  metadata?: Record<string, unknown>
}

export type ModAttackOutcomeRuleResult = AttackOutcomeResult | null | undefined

export type AttackOutcomeRule = (payload: AttackOutcomePayload) => ModAttackOutcomeRuleResult

export type AttackOutcomeEvaluator = (payload: AttackOutcomePayload) => AttackOutcomeResult | null

export interface AttackOutcomeRuleRegistryEntry {
  ruleId: string
  rule: AttackOutcomeRule
  source?: RegistrySourceMeta
}

export interface RegisterAttackOutcomeRuleOptions {
  override?: boolean
  source?: RegistrySourceMeta
}

export type RegisterAttackOutcomeRuleStatus = 'registered' | 'overridden' | 'skipped'

export interface RegisterAttackOutcomeRuleResult {
  status: RegisterAttackOutcomeRuleStatus
  entry: AttackOutcomeRuleRegistryEntry
  previousEntry?: AttackOutcomeRuleRegistryEntry
  unregister: () => void
}

export interface AttackOutcomeRuleRegistry {
  register: (
    ruleId: string,
    rule: AttackOutcomeRule,
    options?: RegisterAttackOutcomeRuleOptions,
  ) => RegisterAttackOutcomeRuleResult
  get: (ruleId: string) => AttackOutcomeRule | null
  listEntries: () => AttackOutcomeRuleRegistryEntry[]
  clear: () => void
}

function normalizeRuleId(ruleId: string): string {
  const normalizedRuleId = ruleId.trim()

  if (!normalizedRuleId) {
    throw new Error('[mod-runtime] registerAttackOutcomeRule 失败：ruleId 不能为空字符串。')
  }

  return normalizedRuleId
}

const NOOP_UNREGISTER = () => {}

export function createAttackOutcomeRuleRegistry(): AttackOutcomeRuleRegistry {
  const entryByRuleId = new Map<string, AttackOutcomeRuleRegistryEntry>()

  return {
    register(ruleId, rule, options = {}) {
      const normalizedRuleId = normalizeRuleId(ruleId)
      const shouldOverride = options.override ?? true
      const previousEntry = entryByRuleId.get(normalizedRuleId)

      if (previousEntry && !shouldOverride) {
        return {
          status: 'skipped',
          entry: previousEntry,
          previousEntry,
          unregister: NOOP_UNREGISTER,
        }
      }

      const nextEntry: AttackOutcomeRuleRegistryEntry = {
        ruleId: normalizedRuleId,
        rule,
        source: options.source,
      }

      entryByRuleId.set(normalizedRuleId, nextEntry)

      const unregister = () => {
        const currentEntry = entryByRuleId.get(normalizedRuleId)

        if (currentEntry !== nextEntry) {
          return
        }

        if (previousEntry) {
          entryByRuleId.set(normalizedRuleId, previousEntry)
          return
        }

        entryByRuleId.delete(normalizedRuleId)
      }

      return {
        status: previousEntry ? 'overridden' : 'registered',
        entry: nextEntry,
        previousEntry,
        unregister,
      }
    },
    get(ruleId) {
      const normalizedRuleId = normalizeRuleId(ruleId)
      return entryByRuleId.get(normalizedRuleId)?.rule ?? null
    },
    listEntries() {
      return [...entryByRuleId.values()]
    },
    clear() {
      entryByRuleId.clear()
    },
  }
}
