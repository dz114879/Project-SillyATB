import type { Skill, StatusEffect } from '@/domain/battle/types'

import {
  createSkillLoadout,
  getAllSkillIds,
  getSkillById,
  setModSkillExtensions,
} from './skillRegistry'
import {
  getAllStatusEffectIds,
  getStatusEffectById,
  setModStatusEffectExtensions,
} from './statusRegistry'

export * from './types'
export {
  createSkillLoadout,
  getAllSkillIds,
  getSkillById,
  setModSkillExtensions,
}
export {
  getAllStatusEffectIds,
  getStatusEffectById,
  setModStatusEffectExtensions,
}
export { createDefaultParticipants } from './characterRegistry'

export function applyModDataExtensions(extensions: {
  skills?: Skill[]
  statusEffects?: StatusEffect[]
}): void {
  if (extensions.skills) {
    setModSkillExtensions(extensions.skills)
  }

  if (extensions.statusEffects) {
    setModStatusEffectExtensions(extensions.statusEffects)
  }
}
