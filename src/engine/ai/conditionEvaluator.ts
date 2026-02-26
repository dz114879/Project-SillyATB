import { matchTagsByRule } from '../../domain/battle/tagMatch'
import type {
  Character,
  NumericStatKey,
  StatusEffect,
} from '../../domain/battle/types'
import { calculateEffectiveDistance } from '../systems/command/targeting'
import { getStatusEffectStackCount } from '../systems/statusSystem'
import type {
  EnemyAiCompareOp,
  EnemyAiCondition,
} from './types'

export interface EnemyAiConditionContext {
  caster: Character
  primaryTarget: Character | null
}

function compareNumeric(left: number, op: EnemyAiCompareOp, right: number): boolean {
  if (op === '>') {
    return left > right
  }

  if (op === '>=') {
    return left >= right
  }

  if (op === '<') {
    return left < right
  }

  if (op === '<=') {
    return left <= right
  }

  if (op === '===') {
    return left === right
  }

  return left !== right
}

function getScopedCharacter(scope: 'self' | 'target', context: EnemyAiConditionContext): Character | null {
  return scope === 'self' ? context.caster : context.primaryTarget
}

function readRatio(character: Character | null, resource: 'hp' | 'mp'): number {
  if (!character) {
    return 0
  }

  if (resource === 'hp') {
    const maxHP = Math.max(1, character.computedStats.maxHP)
    return character.HP / maxHP
  }

  const maxMP = Math.max(1, character.computedStats.maxMP)
  return character.MP / maxMP
}

function readNumericStat(character: Character | null, stat: NumericStatKey): number {
  if (!character) {
    return 0
  }

  if (stat === 'HP') {
    return character.HP
  }

  if (stat === 'MP') {
    return character.MP
  }

  return character.computedStats[stat]
}

function matchStatusByCondition(statusEffect: StatusEffect, condition: Extract<EnemyAiCondition, { type: 'hasStatus' }>): boolean {
  if (condition.statusEffectId && statusEffect.id !== condition.statusEffectId) {
    return false
  }

  if (condition.tags && condition.tags.length > 0) {
    if (!matchTagsByRule(statusEffect.tags, {
      tags: condition.tags,
      matchMode: condition.matchMode ?? 'any',
    })) {
      return false
    }
  }

  const minStacks = Math.max(1, Math.floor(condition.minStacks ?? 1))
  return getStatusEffectStackCount(statusEffect) >= minStacks
}

export function evaluateEnemyAiCondition(
  condition: EnemyAiCondition | undefined,
  context: EnemyAiConditionContext,
): boolean {
  if (!condition) {
    return true
  }

  if (condition.type === 'always') {
    return true
  }

  if (condition.type === 'not') {
    return !evaluateEnemyAiCondition(condition.condition, context)
  }

  if (condition.type === 'and') {
    return condition.conditions.every((item) => evaluateEnemyAiCondition(item, context))
  }

  if (condition.type === 'or') {
    return condition.conditions.some((item) => evaluateEnemyAiCondition(item, context))
  }

  if (condition.type === 'ratio') {
    const actor = getScopedCharacter(condition.scope, context)
    const ratio = readRatio(actor, condition.resource)
    return compareNumeric(ratio, condition.op, condition.value)
  }

  if (condition.type === 'distance') {
    if (!context.primaryTarget) {
      return false
    }

    const distance = calculateEffectiveDistance(context.caster, context.primaryTarget)
    return compareNumeric(distance, condition.op, condition.value)
  }

  if (condition.type === 'stat') {
    const actor = getScopedCharacter(condition.scope, context)
    const statValue = readNumericStat(actor, condition.stat)
    return compareNumeric(statValue, condition.op, condition.value)
  }

  if (condition.type === 'hasStatus') {
    const actor = getScopedCharacter(condition.scope, context)

    if (!actor) {
      return false
    }

    return actor.statusEffects.some((statusEffect) => matchStatusByCondition(statusEffect, condition))
  }

  const actor = getScopedCharacter(condition.scope, context)

  if (!actor) {
    return false
  }

  const statusEffect = actor.statusEffects.find((item) => item.id === condition.statusEffectId)
  const stacks = statusEffect ? getStatusEffectStackCount(statusEffect) : 0

  return compareNumeric(stacks, condition.op, condition.value)
}
