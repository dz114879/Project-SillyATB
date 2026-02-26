import type { Character, Command, Skill } from '@/domain/battle/types'

import type { RegistrySourceMeta } from './customEffectExecutorRegistry'

export interface CommandRulePayload {
  participants: Character[]
  command: Command
  caster: Character | null
  skill: Skill | null
  targets: Character[]
}

export interface CommandRuleBlockResult {
  blocked: true
  reason?: string
}

export type ModCommandRuleResult =
  | boolean
  | null
  | undefined
  | void
  | CommandRuleBlockResult

export type ModCommandRule = (payload: CommandRulePayload) => ModCommandRuleResult

export interface CommandRuleRegistryEntry {
  ruleId: string
  rule: ModCommandRule
  source?: RegistrySourceMeta
}

export interface RegisterCommandRuleOptions {
  override?: boolean
  source?: RegistrySourceMeta
}

export type RegisterCommandRuleStatus = 'registered' | 'overridden' | 'skipped'

export interface RegisterCommandRuleResult {
  status: RegisterCommandRuleStatus
  entry: CommandRuleRegistryEntry
  previousEntry?: CommandRuleRegistryEntry
  unregister: () => void
}

export interface CommandRuleRegistry {
  register: (
    ruleId: string,
    rule: ModCommandRule,
    options?: RegisterCommandRuleOptions,
  ) => RegisterCommandRuleResult
  get: (ruleId: string) => ModCommandRule | null
  listEntries: () => CommandRuleRegistryEntry[]
  clear: () => void
}

function normalizeRuleId(ruleId: string): string {
  const normalizedRuleId = ruleId.trim()

  if (!normalizedRuleId) {
    throw new Error('[mod-runtime] registerCommandRule 失败：ruleId 不能为空字符串。')
  }

  return normalizedRuleId
}

const NOOP_UNREGISTER = () => {}

export function createCommandRuleRegistry(): CommandRuleRegistry {
  const entryByRuleId = new Map<string, CommandRuleRegistryEntry>()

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

      const nextEntry: CommandRuleRegistryEntry = {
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
