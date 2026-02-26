import type { ValidatedMod } from '../types'

export interface SortModsResult {
  sortedMods: ValidatedMod[]
  warnings: string[]
  errors: string[]
}

function compareByOrderThenId(left: ValidatedMod, right: ValidatedMod): number {
  const orderDiff = left.manifest.order - right.manifest.order

  if (orderDiff !== 0) {
    return orderDiff
  }

  return left.manifest.id.localeCompare(right.manifest.id)
}

export function sortMods(validMods: ValidatedMod[]): SortModsResult {
  const warnings: string[] = []
  const errors: string[] = []
  const modById = new Map<string, ValidatedMod>()

  for (const mod of validMods) {
    modById.set(mod.manifest.id, mod)
  }

  const blockedIds = new Set<string>()

  for (const mod of validMods) {
    const missingDeps = mod.manifest.dependsOn.filter((depId) => !modById.has(depId))

    if (missingDeps.length === 0) {
      continue
    }

    blockedIds.add(mod.manifest.id)
    errors.push(`[mod-loader] mod "${mod.manifest.id}" 缺少依赖：${missingDeps.join(', ')}`)
  }

  const sortableMods = validMods
    .filter((mod) => !blockedIds.has(mod.manifest.id))
    .sort(compareByOrderThenId)

  const indegree = new Map<string, number>()
  const outgoing = new Map<string, string[]>()

  for (const mod of sortableMods) {
    indegree.set(mod.manifest.id, 0)
    outgoing.set(mod.manifest.id, [])
  }

  for (const mod of sortableMods) {
    for (const depId of mod.manifest.dependsOn) {
      const source = outgoing.get(depId)

      if (!source) {
        continue
      }

      source.push(mod.manifest.id)
      indegree.set(mod.manifest.id, (indegree.get(mod.manifest.id) ?? 0) + 1)
    }
  }

  const sortedMods: ValidatedMod[] = []
  const sortedIdSet = new Set<string>()
  const queue = sortableMods
    .filter((mod) => (indegree.get(mod.manifest.id) ?? 0) === 0)
    .sort(compareByOrderThenId)

  while (queue.length > 0) {
    const current = queue.shift()

    if (!current) {
      break
    }

    sortedMods.push(current)
    sortedIdSet.add(current.manifest.id)

    for (const targetId of outgoing.get(current.manifest.id) ?? []) {
      const nextIndegree = (indegree.get(targetId) ?? 0) - 1
      indegree.set(targetId, nextIndegree)

      if (nextIndegree !== 0) {
        continue
      }

      const targetMod = modById.get(targetId)

      if (!targetMod || sortedIdSet.has(targetId)) {
        continue
      }

      queue.push(targetMod)
      queue.sort(compareByOrderThenId)
    }
  }

  if (sortedMods.length !== sortableMods.length) {
    const cyclicIds = sortableMods
      .filter((mod) => !sortedIdSet.has(mod.manifest.id))
      .map((mod) => mod.manifest.id)
      .sort((left, right) => left.localeCompare(right))

    if (cyclicIds.length > 0) {
      errors.push(`[mod-loader] 检测到循环依赖，以下 mod 已被跳过：${cyclicIds.join(' -> ')}`)
    }
  }

  return {
    sortedMods,
    warnings,
    errors,
  }
}
