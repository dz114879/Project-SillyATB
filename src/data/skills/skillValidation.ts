import type { Skill, SkillEffect } from '../../domain/battle/types'

function validateSkillEffectIdsUnique(skill: Skill): void {
  const seen = new Set<string>()

  for (const effect of skill.effects) {
    if (seen.has(effect.id)) {
      throw new Error(`技能 ${skill.id} 存在重复 effect.id: ${effect.id}`)
    }

    seen.add(effect.id)
  }
}

function validateCustomEffectExecutorId(skill: Skill, effect: SkillEffect): void {
  if (effect.type !== 'custom') {
    return
  }

  const executorId = typeof effect.executorId === 'string'
    ? effect.executorId.trim()
    : ''

  if (!executorId) {
    throw new Error(`技能 ${skill.id} 的 custom effect ${effect.id} 缺少 executorId。`)
  }
}

export function validateSkillLibrary(skills: Skill[]): void {
  for (const skill of skills) {
    validateSkillEffectIdsUnique(skill)

    for (const effect of skill.effects) {
      validateCustomEffectExecutorId(skill, effect)
    }
  }
}
