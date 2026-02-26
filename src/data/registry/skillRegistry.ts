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

  assertUniqueIds(mergedSkills, '技能库')
  validateSkillLibrary(mergedSkills)

  const library: Record<SkillId, Skill> = {}

  for (const skill of mergedSkills) {
    library[skill.id] = cloneValue(skill)
  }

  return {
    library,
    allIds: Object.keys(library) as SkillId[],
  }
}

const skillRegistry = buildSkillRegistry()

export function getSkillById(skillId: SkillId): Skill | null {
  const skill = skillRegistry.library[skillId]
  return skill ? cloneValue(skill) : null
}

export function getAllSkillIds(): SkillId[] {
  return [...skillRegistry.allIds]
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
