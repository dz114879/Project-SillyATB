export interface HotkeyConflictResolutionItem {
  settingId: string
  previousCode: string
}

export interface HotkeyBindingResolution {
  normalizedCode: string | null
  updates: Record<string, string>
  conflicts: HotkeyConflictResolutionItem[]
}

const KEYBOARD_CODE_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/

export function normalizeKeyCode(code: unknown, allowEmpty = true): string | null {
  if (typeof code !== 'string') {
    return null
  }

  const normalized = code.trim()

  if (!normalized) {
    return allowEmpty ? '' : null
  }

  if (!KEYBOARD_CODE_PATTERN.test(normalized)) {
    return null
  }

  return normalized
}

export function parseHotkeyList(csv: unknown): string[] {
  if (typeof csv !== 'string' || !csv.trim()) {
    return []
  }

  const deduplicated = new Set<string>()

  csv
    .split(',')
    .map((item) => normalizeKeyCode(item, false))
    .forEach((normalized) => {
      if (!normalized) {
        return
      }

      deduplicated.add(normalized)
    })

  return [...deduplicated].sort((left, right) => left.localeCompare(right, 'en'))
}

export function stringifyHotkeyList(list: readonly string[]): string {
  const deduplicated = new Set<string>()

  list.forEach((item) => {
    const normalized = normalizeKeyCode(item, false)

    if (!normalized) {
      return
    }

    deduplicated.add(normalized)
  })

  return [...deduplicated]
    .sort((left, right) => left.localeCompare(right, 'en'))
    .join(',')
}

export function applyBindingWithConflictResolution(
  targetSettingId: string,
  nextCode: unknown,
  allHotkeyValues: Record<string, string | undefined>,
): HotkeyBindingResolution {
  const normalizedCode = normalizeKeyCode(nextCode)

  if (normalizedCode === null) {
    return {
      normalizedCode,
      updates: {},
      conflicts: [],
    }
  }

  const updates: Record<string, string> = {
    [targetSettingId]: normalizedCode,
  }
  const conflicts: HotkeyConflictResolutionItem[] = []

  if (!normalizedCode) {
    return {
      normalizedCode,
      updates,
      conflicts,
    }
  }

  Object.entries(allHotkeyValues).forEach(([settingId, value]) => {
    if (settingId === targetSettingId) {
      return
    }

    const existingCode = normalizeKeyCode(value)

    if (!existingCode || existingCode !== normalizedCode) {
      return
    }

    updates[settingId] = ''
    conflicts.push({
      settingId,
      previousCode: existingCode,
    })
  })

  return {
    normalizedCode,
    updates,
    conflicts,
  }
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const nearestEditable = target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')

  return nearestEditable instanceof HTMLElement
}
