interface LinePickerBucketState {
  bag: string[]
  lastLine: string | null
  sourceSignature: string
}

export interface DialogueLinePickerState {
  buckets: Map<string, LinePickerBucketState>
}

function createBucketState(): LinePickerBucketState {
  return {
    bag: [],
    lastLine: null,
    sourceSignature: '',
  }
}

function normalizeLines(lines: string[]): string[] {
  const normalized: string[] = []
  const seen = new Set<string>()

  for (const line of lines) {
    const trimmedLine = line.trim()

    if (!trimmedLine || seen.has(trimmedLine)) {
      continue
    }

    seen.add(trimmedLine)
    normalized.push(trimmedLine)
  }

  return normalized
}

function createSignature(lines: string[]): string {
  return lines.join('\u0001')
}

function shuffleLines(lines: string[], random: () => number): string[] {
  const shuffled = [...lines]

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const targetIndex = Math.floor(random() * (index + 1))
    const currentValue = shuffled[index]

    shuffled[index] = shuffled[targetIndex]
    shuffled[targetIndex] = currentValue
  }

  return shuffled
}

function avoidConsecutiveRepeat(state: LinePickerBucketState): void {
  if (!state.lastLine || state.bag.length <= 1 || state.bag[0] !== state.lastLine) {
    return
  }

  const alternativeIndex = state.bag.findIndex((line) => line !== state.lastLine)

  if (alternativeIndex <= 0) {
    return
  }

  const firstLine = state.bag[0]
  state.bag[0] = state.bag[alternativeIndex]
  state.bag[alternativeIndex] = firstLine
}

export function createDialogueLinePickerState(): DialogueLinePickerState {
  return {
    buckets: new Map<string, LinePickerBucketState>(),
  }
}

export function pickLine(
  bucketKey: string,
  lines: string[],
  state: DialogueLinePickerState,
  random: () => number = Math.random,
): string | null {
  const normalizedLines = normalizeLines(lines)

  if (normalizedLines.length === 0) {
    return null
  }

  const sourceSignature = createSignature(normalizedLines)
  const bucketState = state.buckets.get(bucketKey) ?? createBucketState()

  if (bucketState.sourceSignature !== sourceSignature) {
    bucketState.bag = []
    bucketState.sourceSignature = sourceSignature
  }

  if (bucketState.bag.length === 0) {
    bucketState.bag = shuffleLines(normalizedLines, random)
    avoidConsecutiveRepeat(bucketState)
  }

  const nextLine = bucketState.bag.shift() ?? null

  if (!nextLine) {
    state.buckets.set(bucketKey, bucketState)
    return null
  }

  bucketState.lastLine = nextLine
  state.buckets.set(bucketKey, bucketState)

  return nextLine
}
