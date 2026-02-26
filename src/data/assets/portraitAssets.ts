import { assetManifest } from '@/customData/assets'
import type { CharacterId } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

const portraitModules = import.meta.glob('/src/assets/portraits/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>

function warnInvalidManifestCharacterId(manifestKey: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[portraitAssets] assetManifest.portraits 的 key="${manifestKey}" 不是有效角色 ID，已忽略。`)
}

function parseCharacterIdFromAssetPath(assetPath: string): CharacterId | null {
  const fileName = assetPath.split('/').pop()?.split('.').slice(0, -1).join('.') ?? ''
  const normalized = fileName
    .toLowerCase()
    .replace(/^character[-_]?/, '')
    .replace(/^char[-_]?/, '')

  const parsedId = Number.parseInt(normalized, 10)

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    return null
  }

  return parsedId
}

function parseCharacterIdFromManifestKey(manifestKey: string): CharacterId | null {
  const parsedId = Number.parseInt(manifestKey, 10)

  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    return null
  }

  return parsedId
}

function buildPortraitAssetMap(): Partial<Record<CharacterId, string>> {
  const result: Partial<Record<CharacterId, string>> = {}

  Object.entries(portraitModules).forEach(([assetPath, assetUrl]) => {
    const characterId = parseCharacterIdFromAssetPath(assetPath)

    if (characterId === null) {
      return
    }

    result[characterId] = assetUrl
  })

  Object.entries(assetManifest.portraits).forEach(([manifestKey, rawAssetUrl]) => {
    const characterId = parseCharacterIdFromManifestKey(manifestKey)

    if (characterId === null) {
      warnInvalidManifestCharacterId(manifestKey)
      return
    }

    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.portraits.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    result[characterId] = normalizedAssetUrl
  })

  return result
}

export const PORTRAIT_ASSETS_BY_CHARACTER_ID: Readonly<Partial<Record<CharacterId, string>>> = Object.freeze(buildPortraitAssetMap())

export function resolvePortraitByCharacterId(characterId: CharacterId): string | null {
  return PORTRAIT_ASSETS_BY_CHARACTER_ID[characterId] ?? null
}
