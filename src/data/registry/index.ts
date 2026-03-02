import type { FieldEffectDefinition, Skill, StatusEffect } from '@/domain/battle/types'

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
import {
  getAllFieldEffectIds,
  getFieldEffectById,
  setModFieldEffectExtensions,
} from './fieldEffectRegistry'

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
export {
  getAllFieldEffectIds,
  getFieldEffectById,
  setModFieldEffectExtensions,
}
export { createDefaultParticipants } from './characterRegistry'

export function applyModDataExtensions(extensions: {
  skills?: Skill[]
  statusEffects?: StatusEffect[]
  fieldEffects?: FieldEffectDefinition[]
}): void {
  if (extensions.skills) {
    setModSkillExtensions(extensions.skills)
  }

  if (extensions.statusEffects) {
    setModStatusEffectExtensions(extensions.statusEffects)
  }

  if (extensions.fieldEffects) {
    setModFieldEffectExtensions(extensions.fieldEffects)
  }
}
