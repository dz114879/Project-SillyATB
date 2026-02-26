import type { Skill } from '@/domain/battle/types'

import type {
  CommandPanelUiConfig,
  CommandSkillFolderConfig,
} from '../configs/battleUi.config'

export interface SkillFolderSection {
  id: string
  labelKey: string
  skills: Skill[]
  isFallback: boolean
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase()
}

function matchAnyTag(skill: Skill, tagsAny: string[]): boolean {
  if (tagsAny.length === 0) {
    return false
  }

  const skillTagSet = new Set(skill.tags.map((tag) => normalizeTag(tag)))
  return tagsAny.some((tag) => skillTagSet.has(normalizeTag(tag)))
}

function ensureFolderSection(folder: CommandSkillFolderConfig): SkillFolderSection {
  return {
    id: folder.id,
    labelKey: folder.labelKey,
    skills: [],
    isFallback: false,
  }
}

export function buildSkillFolderSections(skills: Skill[], config: CommandPanelUiConfig): SkillFolderSection[] {
  const sections = config.folders.map((folder) => ensureFolderSection(folder))
  const skillMap = new Map(skills.map((skill) => [skill.id, skill] as const))
  const assignedSkillIds = new Set<string>()

  config.folders.forEach((folder, index) => {
    const section = sections[index]

    for (const skillId of folder.skillIds ?? []) {
      const skill = skillMap.get(skillId)

      if (!skill || assignedSkillIds.has(skill.id)) {
        continue
      }

      section.skills.push(skill)
      assignedSkillIds.add(skill.id)
    }
  })

  config.folders.forEach((folder, index) => {
    const section = sections[index]
    const folderTags = folder.tagsAny ?? []

    if (folderTags.length === 0) {
      return
    }

    for (const skill of skills) {
      if (assignedSkillIds.has(skill.id)) {
        continue
      }

      if (!matchAnyTag(skill, folderTags)) {
        continue
      }

      section.skills.push(skill)
      assignedSkillIds.add(skill.id)
    }
  })

  if (!config.fallbackFolder) {
    return sections
  }

  const fallbackSkills = skills.filter((skill) => !assignedSkillIds.has(skill.id))

  if (fallbackSkills.length === 0) {
    return sections
  }

  return [
    ...sections,
    {
      id: config.fallbackFolder.id,
      labelKey: config.fallbackFolder.labelKey,
      skills: fallbackSkills,
      isFallback: true,
    },
  ]
}
