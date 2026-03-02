import type {
  SkillMatchRule,
  SkillTriggeredLines,
} from '@/domain/battle/types/dialogueBubble'

function normalizeTags(tags: string[]): Set<string> {
  const normalized = new Set<string>()

  for (const tag of tags) {
    const trimmedTag = tag.trim()

    if (!trimmedTag) {
      continue
    }

    normalized.add(trimmedTag)
  }

  return normalized
}

export function matchSkillRule(
  rule: SkillMatchRule,
  skillId: string | null,
  skillTags: string[],
): boolean {
  if (rule.type === 'specificSkill') {
    if (!skillId) {
      return false
    }

    return skillId === rule.skillId
  }

  if (rule.type === 'skillId') {
    if (!skillId) {
      return false
    }

    return rule.skillIds.includes(skillId)
  }

  const requiredTags = normalizeTags(rule.tags)

  if (requiredTags.size === 0) {
    return false
  }

  const candidateTagSet = normalizeTags(skillTags)

  if (candidateTagSet.size === 0) {
    return false
  }

  const matchMode = rule.matchMode ?? 'any'

  if (matchMode === 'all') {
    for (const requiredTag of requiredTags) {
      if (!candidateTagSet.has(requiredTag)) {
        return false
      }
    }

    return true
  }

  for (const requiredTag of requiredTags) {
    if (candidateTagSet.has(requiredTag)) {
      return true
    }
  }

  return false
}

export function resolveTriggeredLinesBySkill(
  rules: SkillTriggeredLines[] | undefined,
  skillId: string | null,
  skillTags: string[],
): string[] {
  if (!rules || rules.length === 0) {
    return []
  }

  for (const ruleEntry of rules) {
    if (!matchSkillRule(ruleEntry.rule, skillId, skillTags)) {
      continue
    }

    return ruleEntry.lines.filter((line) => line.trim().length > 0)
  }

  return []
}
