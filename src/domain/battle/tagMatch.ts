import type { StatusTagMatchRule, TagMatchMode } from './types'

function normalizeMatchMode(mode: TagMatchMode | undefined): TagMatchMode {
  return mode === 'all' ? 'all' : 'any'
}

export function matchTagsByRule(sourceTags: string[], rule: StatusTagMatchRule | undefined): boolean {
  if (!rule) {
    return false
  }

  const requiredTags = rule.tags.filter((tag) => tag.trim().length > 0)

  if (requiredTags.length === 0) {
    return false
  }

  const sourceTagSet = new Set(sourceTags)
  const mode = normalizeMatchMode(rule.matchMode)

  if (mode === 'all') {
    return requiredTags.every((tag) => sourceTagSet.has(tag))
  }

  return requiredTags.some((tag) => sourceTagSet.has(tag))
}
