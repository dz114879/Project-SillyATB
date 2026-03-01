import type { CustomDataBlock } from '@/customData/types'

function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }

  return JSON.parse(JSON.stringify(value)) as T
}

function isValidMode(mode: unknown): mode is 'replace' | 'append' {
  return mode === 'replace' || mode === 'append'
}

const ZERO_WIDTH_CHARACTERS_REGEX = /[\u200B\u200C\u200D\u2060\uFEFF]/u
const ILLEGAL_DISPLAY_NAME_CHARACTERS_REGEX = /[<>&]/u

export const DEFAULT_MISSING_DISPLAY_NAME = 'MissingNo.'

function warnInvalidDisplayName(
  sourceLabel: string,
  rawName: unknown,
  reason: string,
  fallbackName: string,
): void {
  console.warn(
    `[registry] ${sourceLabel} 的 name 非法（${reason}），已回退为默认名 "${fallbackName}"。`,
    rawName,
  )
}

export function normalizeDisplayName(
  rawName: unknown,
  sourceLabel: string,
  fallbackName = DEFAULT_MISSING_DISPLAY_NAME,
): string {
  if (typeof rawName !== 'string') {
    warnInvalidDisplayName(sourceLabel, rawName, '不是字符串', fallbackName)
    return fallbackName
  }

  const normalizedName = rawName.trim()

  if (!normalizedName) {
    warnInvalidDisplayName(sourceLabel, rawName, '为空字符串', fallbackName)
    return fallbackName
  }

  if (ZERO_WIDTH_CHARACTERS_REGEX.test(normalizedName)) {
    warnInvalidDisplayName(sourceLabel, rawName, '包含零宽字符', fallbackName)
    return fallbackName
  }

  if (ILLEGAL_DISPLAY_NAME_CHARACTERS_REGEX.test(normalizedName)) {
    warnInvalidDisplayName(sourceLabel, rawName, '包含非法字符 < > &', fallbackName)
    return fallbackName
  }

  return normalizedName
}

export function normalizeCustomDataBlock<T>(
  block: CustomDataBlock<T>,
  sourceLabel: string,
): CustomDataBlock<T> {
  if (!isValidMode(block.mode)) {
    throw new Error(`[registry] ${sourceLabel} 的 mode 非法，仅支持 "replace" | "append"。`)
  }

  if (!Array.isArray(block.items)) {
    throw new Error(`[registry] ${sourceLabel} 的 items 必须为数组。`)
  }

  return {
    mode: block.mode,
    items: cloneValue(block.items),
  }
}

export function mergeBuiltinWithCustom<T>(
  builtinItems: T[],
  customBlock: CustomDataBlock<T>,
): T[] {
  if (customBlock.mode === 'replace') {
    return cloneValue(customBlock.items)
  }

  return [
    ...cloneValue(builtinItems),
    ...cloneValue(customBlock.items),
  ]
}

export function assertUniqueIds<T extends { id: string | number }>(items: T[], sourceLabel: string): void {
  const seen = new Set<string | number>()

  for (const item of items) {
    if (seen.has(item.id)) {
      throw new Error(`[registry] ${sourceLabel} 存在重复 id: ${item.id}`)
    }

    seen.add(item.id)
  }
}

export function assertUniqueStrings(values: string[], sourceLabel: string): void {
  const seen = new Set<string>()

  for (const value of values) {
    if (seen.has(value)) {
      throw new Error(`[registry] ${sourceLabel} 存在重复值: ${value}`)
    }

    seen.add(value)
  }
}

export { cloneValue }
