import type { Character, Skill } from '../../../domain/battle/types'
import type { CommandValidationFailure } from './types'

export function validateResourceCost(caster: Character, skill: Skill): CommandValidationFailure | null {
  const hpCost = Math.max(0, skill.cost.hp ?? 0)
  const mpCost = Math.max(0, skill.cost.mp ?? 0)

  if (caster.HP <= hpCost) {
    return {
      code: 'resource',
      reason: `HP 不足（需要 ${hpCost}，当前 ${caster.HP}）。`,
    }
  }

  if (caster.MP < mpCost) {
    return {
      code: 'resource',
      reason: `MP 不足（需要 ${mpCost}，当前 ${caster.MP}）。`,
    }
  }

  return null
}

export function validateCooldown(caster: Character, skill: Skill): CommandValidationFailure | null {
  const remaining = caster.cooldownMap[skill.id] ?? 0

  if (remaining > 0) {
    return {
      code: 'cooldown',
      reason: `技能 ${skill.name} 冷却中（剩余 ${remaining} tick）。`,
    }
  }

  return null
}

export function applySkillCost(caster: Character, skill: Skill): void {
  const hpCost = Math.max(0, skill.cost.hp ?? 0)
  const mpCost = Math.max(0, skill.cost.mp ?? 0)

  caster.HP = Math.max(1, caster.HP - hpCost)
  caster.MP = Math.max(0, caster.MP - mpCost)
}
