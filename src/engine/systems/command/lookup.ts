import type { Character, Skill } from '../../../domain/battle/types'

export function getCharacterById(participants: Character[], characterId: number): Character | null {
  return participants.find((participant) => participant.id === characterId) ?? null
}

export function getSkillById(caster: Character, skillId: string): Skill | null {
  return caster.skillList.find((skill) => skill.id === skillId) ?? null
}
