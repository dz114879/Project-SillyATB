import type {
  EnemyAiCompareOp,
  NumericStatKey,
  TagMatchMode,
} from '../../../domain/battle/types'

import {
  ENEMY_AI_COMPARE_OPS,
  NUMERIC_STAT_KEYS,
} from './constants'

export function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }

  return JSON.parse(JSON.stringify(value)) as T
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  const deduped = new Set<string>()

  for (const item of value) {
    if (typeof item !== 'string') {
      continue
    }

    const normalized = item.trim()

    if (!normalized) {
      continue
    }

    deduped.add(normalized)
  }

  return [...deduped]
}

export function normalizeMatchMode(value: unknown): TagMatchMode | undefined {
  return value === 'all' || value === 'any'
    ? value
    : undefined
}

export function normalizeCompareOp(value: unknown, fallback: EnemyAiCompareOp): EnemyAiCompareOp {
  return typeof value === 'string' && ENEMY_AI_COMPARE_OPS.includes(value as EnemyAiCompareOp)
    ? value as EnemyAiCompareOp
    : fallback
}

export function normalizeNumericStatKey(value: unknown): NumericStatKey | null {
  if (typeof value !== 'string') {
    return null
  }

  return NUMERIC_STAT_KEYS.includes(value as NumericStatKey)
    ? value as NumericStatKey
    : null
}
