export function clampRandom(random: () => number): number {
  const raw = random()

  if (!Number.isFinite(raw)) {
    return 0
  }

  if (raw <= 0) {
    return 0
  }

  if (raw >= 1) {
    return 0.999999999
  }

  return raw
}

export function pickRandomItem<T>(items: T[], random: () => number): T | null {
  if (items.length === 0) {
    return null
  }

  const index = Math.floor(clampRandom(random) * items.length)
  return items[index] ?? null
}

export function createRandomOrderIndices(length: number, random: () => number): number[] {
  const indices = Array.from({ length }, (_, index) => index)

  for (let index = indices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(clampRandom(random) * (index + 1))
    const current = indices[index]
    indices[index] = indices[swapIndex]
    indices[swapIndex] = current
  }

  return indices
}

export interface WeightedRandomEntry<T> {
  item: T
  weight: number
}

export function pickWeightedRandomItem<T>(entries: WeightedRandomEntry<T>[], random: () => number): T | null {
  const validEntries = entries
    .map((entry) => ({
      item: entry.item,
      weight: Number.isFinite(entry.weight) && entry.weight > 0 ? entry.weight : 0,
    }))
    .filter((entry) => entry.weight > 0)

  if (validEntries.length === 0) {
    return null
  }

  const totalWeight = validEntries.reduce((sum, entry) => sum + entry.weight, 0)

  if (totalWeight <= 0) {
    return null
  }

  let cursor = clampRandom(random) * totalWeight

  for (const entry of validEntries) {
    cursor -= entry.weight

    if (cursor <= 0) {
      return entry.item
    }
  }

  return validEntries[validEntries.length - 1]?.item ?? null
}
