import { assetManifest } from '@/customData/assets'
import type { CharacterId } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

export const TRANSPARENT_AVATAR_PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='

const avatarModules = import.meta.glob('/src/assets/avatars/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>

function warnInvalidManifestCharacterId(manifestKey: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[avatarAssets] assetManifest.avatars 的 key="${manifestKey}" 不是有效角色 ID，已忽略。`)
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

function buildAvatarAssetMap(): Partial<Record<CharacterId, string>> {
  const result: Partial<Record<CharacterId, string>> = {}

  Object.entries(avatarModules).forEach(([assetPath, assetUrl]) => {
    const characterId = parseCharacterIdFromAssetPath(assetPath)

    if (characterId === null) {
      return
    }

    result[characterId] = assetUrl
  })

  Object.entries(assetManifest.avatars).forEach(([manifestKey, rawAssetUrl]) => {
    const characterId = parseCharacterIdFromManifestKey(manifestKey)

    if (characterId === null) {
      warnInvalidManifestCharacterId(manifestKey)
      return
    }

    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.avatars.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    result[characterId] = normalizedAssetUrl
  })

  return result
}

export const AVATAR_ASSETS_BY_CHARACTER_ID: Readonly<Partial<Record<CharacterId, string>>> = Object.freeze(buildAvatarAssetMap())

export function resolveAvatarByCharacterId(characterId: CharacterId): string | null {
  return AVATAR_ASSETS_BY_CHARACTER_ID[characterId] ?? null
}
