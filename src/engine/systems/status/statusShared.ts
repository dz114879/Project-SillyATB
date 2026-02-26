import type { CharacterBaseStats, StatusEffect } from '../../../domain/battle/types'

export const BASE_STAT_KEYS: (keyof CharacterBaseStats)[] = [
  'maxHP',
  'maxMP',
  'SPD',
  'ATK',
  'DEF',
  'AGI',
  'HIT',
  'reach',
  'moveSpeed',
  'defenseEfficiency',
]

export function cloneStatusEffect(statusEffect: StatusEffect): StatusEffect {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(statusEffect)
  }

  return JSON.parse(JSON.stringify(statusEffect)) as StatusEffect
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function toPositiveInteger(value: unknown, fallback: number): number {
  if (!isFiniteNumber(value)) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

function sanitizeStatValue(stat: keyof CharacterBaseStats, value: number): number {
  if (!isFiniteNumber(value)) {
    return stat === 'maxMP' || stat === 'defenseEfficiency' ? 0 : 1
  }

  if (stat === 'maxMP' || stat === 'defenseEfficiency') {
    return Math.max(0, value)
  }

  return Math.max(1, value)
}

export function sanitizeComputedStats(stats: CharacterBaseStats): CharacterBaseStats {
  const nextStats = { ...stats }

  for (const statKey of BASE_STAT_KEYS) {
    nextStats[statKey] = sanitizeStatValue(statKey, nextStats[statKey])
  }

  return nextStats
}

export function getStatusEffectStackCount(statusEffect: StatusEffect): number {
  if (!isFiniteNumber(statusEffect.stacks)) {
    return 1
  }

  return Math.max(0, Math.floor(statusEffect.stacks))
}
