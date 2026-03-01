import type {
  EnemyCastAiConfig,
  EnemyComplexPriorityRule,
} from '../../../domain/battle/types'

import { normalizeCondition } from './normalizeCondition'
import {
  cloneValue,
  isRecord,
  normalizeMatchMode,
  normalizeStringArray,
} from './shared'

export function normalizePriorityRule(rule: unknown): EnemyComplexPriorityRule | null {
  if (!isRecord(rule) || typeof rule.type !== 'string') {
    return null
  }

  const selector = isRecord(rule.selector)
    ? {
        skillIds: normalizeStringArray(rule.selector.skillIds),
        skillTags: normalizeStringArray(rule.selector.skillTags),
        matchMode: normalizeMatchMode(rule.selector.matchMode),
      }
    : undefined

  const normalizedSelector = selector
    ? {
        ...(selector.skillIds.length > 0 ? { skillIds: selector.skillIds } : {}),
        ...(selector.skillTags.length > 0 ? { skillTags: selector.skillTags } : {}),
        ...(selector.matchMode ? { matchMode: selector.matchMode } : {}),
      }
    : undefined

  const when = normalizeCondition(rule.when)

  if (rule.type === 'set') {
    const value = typeof rule.value === 'number' && Number.isFinite(rule.value)
      ? rule.value
      : 0

    return {
      type: 'set',
      selector: normalizedSelector,
      when: when ?? undefined,
      value,
    }
  }

  if (rule.type === 'scale') {
    const ratio = typeof rule.ratio === 'number' && Number.isFinite(rule.ratio)
      ? Math.max(0, rule.ratio)
      : 1

    return {
      type: 'scale',
      selector: normalizedSelector,
      when: when ?? undefined,
      ratio,
    }
  }

  return null
}

export function normalizeComplexConfig(
  base: EnemyCastAiConfig['complex'],
  override: unknown,
): EnemyCastAiConfig['complex'] {
  if (!isRecord(override)) {
    return cloneValue(base)
  }

  const basePriority = typeof override.basePriority === 'number' && Number.isFinite(override.basePriority)
    ? override.basePriority
    : base.basePriority

  const recalcIntervalTick = typeof override.recalcIntervalTick === 'number' && Number.isFinite(override.recalcIntervalTick)
    ? Math.max(1, Math.floor(override.recalcIntervalTick))
    : base.recalcIntervalTick

  const rules = Array.isArray(override.rules)
    ? override.rules
      .map((rule) => normalizePriorityRule(rule))
      .filter((rule): rule is EnemyComplexPriorityRule => rule !== null)
    : cloneValue(base.rules)

  return {
    basePriority,
    recalcIntervalTick,
    rules,
  }
}
