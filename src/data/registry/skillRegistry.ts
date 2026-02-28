import { customSkills } from '@/customData/skills'
import type {
  Skill,
  SkillId,
} from '@/domain/battle/types'

import {
  COMMON_SKILL_IDS,
  getCommonSkillById,
} from '../skills/commonSkills'
import { validateSkillLibrary } from '../skills/skillValidation'
import {
  assertUniqueIds,
  cloneValue,
  mergeBuiltinWithCustom,
  normalizeCustomDataBlock,
} from './validators'

interface SkillRegistryBuildResult {
  library: Record<SkillId, Skill>
  allIds: SkillId[]
}

let modSkillExtensions: Skill[] = []
let cachedSkillRegistry: SkillRegistryBuildResult | null = null

function buildBuiltinSkills(): Skill[] {
  return COMMON_SKILL_IDS.map((skillId) => {
    const skill = getCommonSkillById(skillId)

    if (!skill) {
      throw new Error(`[registry] builtin 技能缺失定义: ${skillId}`)
    }

    return skill
  })
}

function buildSkillRegistry(): SkillRegistryBuildResult {
  const builtinSkills = buildBuiltinSkills()
  const normalizedCustomBlock = normalizeCustomDataBlock(customSkills, 'src/customData/skills.ts')
  const mergedSkills = mergeBuiltinWithCustom(builtinSkills, normalizedCustomBlock)
  const mergedWithMods = [
    ...mergedSkills,
    ...cloneValue(modSkillExtensions),
  ]

  assertUniqueIds(mergedWithMods, '技能库')
  validateSkillLibrary(mergedWithMods)

  const library: Record<SkillId, Skill> = {}

  for (const skill of mergedWithMods) {
    library[skill.id] = cloneValue(skill)
  }

  return {
    library,
    allIds: Object.keys(library) as SkillId[],
  }
}

function getSkillRegistry(): SkillRegistryBuildResult {
  if (!cachedSkillRegistry) {
    cachedSkillRegistry = buildSkillRegistry()
  }

  return cachedSkillRegistry
}

export function setModSkillExtensions(skills: Skill[]): void {
  modSkillExtensions = cloneValue(skills)
  cachedSkillRegistry = null
}

export function getSkillById(skillId: SkillId): Skill | null {
  const skill = getSkillRegistry().library[skillId]
  return skill ? cloneValue(skill) : null
}

export function getAllSkillIds(): SkillId[] {
  return [...getSkillRegistry().allIds]
}

export function createSkillLoadout(skillIds: SkillId[]): Skill[] {
  const loadout: Skill[] = []
  const seen = new Set<SkillId>()

  for (const skillId of skillIds) {
    if (seen.has(skillId)) {
      throw new Error(`角色技能配置存在重复 skillId: ${skillId}`)
    }

    const skill = getSkillById(skillId)

    if (!skill) {
      throw new Error(`未找到技能定义: ${skillId}`)
    }

    loadout.push(skill)
    seen.add(skillId)
  }

  return loadout
}
