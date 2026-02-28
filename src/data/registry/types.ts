import type {
  Character,
  Skill,
  SkillId,
  StatusEffect,
  StatusEffectId,
} from '@/domain/battle/types'

export interface SkillRegistryApi {
  getSkillById: (skillId: SkillId) => Skill | null
  createSkillLoadout: (skillIds: SkillId[], sourceLabel?: string) => Skill[]
  getAllSkillIds: () => SkillId[]
}

export interface StatusRegistryApi {
  getStatusEffectById: (statusEffectId: StatusEffectId) => StatusEffect | null
  getAllStatusEffectIds: () => StatusEffectId[]
}

export interface CharacterRegistryApi {
  createDefaultParticipants: () => Character[]
}

export type DataRegistryApi = SkillRegistryApi & StatusRegistryApi & CharacterRegistryApi
