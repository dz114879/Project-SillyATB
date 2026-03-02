import type { EnemyAiCondition } from '../../../domain/battle/types'

import {
  isRecord,
  normalizeCompareOp,
  normalizeMatchMode,
  normalizeNumericStatKey,
  normalizeStringArray,
} from './shared'

export function normalizeCondition(condition: unknown): EnemyAiCondition | null {
  if (!isRecord(condition) || typeof condition.type !== 'string') {
    return null
  }

  if (condition.type === 'always') {
    return { type: 'always' }
  }

  if (condition.type === 'not') {
    const child = normalizeCondition(condition.condition)

    if (!child) {
      return null
    }

    return {
      type: 'not',
      condition: child,
    }
  }

  if (condition.type === 'and' || condition.type === 'or') {
    if (!Array.isArray(condition.conditions)) {
      return null
    }

    const children = condition.conditions
      .map((item) => normalizeCondition(item))
      .filter((item): item is EnemyAiCondition => item !== null)

    if (children.length === 0) {
      return null
    }

    return {
      type: condition.type,
      conditions: children,
    }
  }

  if (condition.type === 'ratio') {
    const scope = condition.scope === 'target' ? 'target' : 'self'
    const resource = condition.resource === 'mp' ? 'mp' : 'hp'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'ratio',
      scope,
      resource,
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'distance') {
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'distance',
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'stat') {
    const stat = normalizeNumericStatKey(condition.stat)

    if (!stat) {
      return null
    }

    const scope = condition.scope === 'target' ? 'target' : 'self'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'stat',
      scope,
      stat,
      op: normalizeCompareOp(condition.op, '<='),
      value,
    }
  }

  if (condition.type === 'hasStatus') {
    const scope = condition.scope === 'target' ? 'target' : 'self'
    const statusEffectId = typeof condition.statusEffectId === 'string' && condition.statusEffectId.trim()
      ? condition.statusEffectId.trim()
      : undefined
    const tags = normalizeStringArray(condition.tags)

    if (!statusEffectId && tags.length === 0) {
      return null
    }

    const minStacks = typeof condition.minStacks === 'number' && Number.isFinite(condition.minStacks)
      ? Math.max(1, Math.floor(condition.minStacks))
      : undefined

    return {
      type: 'hasStatus',
      scope,
      statusEffectId,
      tags: tags.length > 0 ? tags : undefined,
      matchMode: normalizeMatchMode(condition.matchMode),
      minStacks,
    }
  }

  if (condition.type === 'statusStack') {
    if (typeof condition.statusEffectId !== 'string' || !condition.statusEffectId.trim()) {
      return null
    }

    const scope = condition.scope === 'target' ? 'target' : 'self'
    const value = typeof condition.value === 'number' && Number.isFinite(condition.value)
      ? condition.value
      : 0

    return {
      type: 'statusStack',
      scope,
      statusEffectId: condition.statusEffectId.trim(),
      op: normalizeCompareOp(condition.op, '>='),
      value,
    }
  }

  return null
}
