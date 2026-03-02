import type {
  Character,
  FieldEffectDefinition,
  FieldEffectId,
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

export interface FieldEffectRegistryApi {
  getFieldEffectById: (fieldEffectId: FieldEffectId) => FieldEffectDefinition | null
  getAllFieldEffectIds: () => FieldEffectId[]
}

export interface CharacterRegistryApi {
  createDefaultParticipants: () => Character[]
}

export type DataRegistryApi = SkillRegistryApi
  & StatusRegistryApi
  & FieldEffectRegistryApi
  & CharacterRegistryApi
