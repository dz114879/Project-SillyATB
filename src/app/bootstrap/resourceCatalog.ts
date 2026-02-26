import { assetManifest } from '@/customData/assets'
import { AVATAR_ASSETS_BY_CHARACTER_ID } from '@/data/assets/avatarAssets'
import { ARENA_BACKGROUND_IMAGES } from '@/data/assets/arenaBackgroundAssets'
import { PORTRAIT_ASSETS_BY_CHARACTER_ID } from '@/data/assets/portraitAssets'
import { SOUND_EFFECT_ASSETS_BY_KEY } from '@/data/assets/soundEffectAssets'
import { SKILL_ICON_ASSETS } from '@/data/assets/skillIconAssets'
import { STATUS_EFFECT_ICON_ASSETS } from '@/data/assets/statusEffectIconAssets'

import type {
  BootstrapResourceItem,
  BootstrapTaskDefinition,
} from './types'

function isRemoteHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

function toManifestRemoteHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null
  }

  const normalized = raw.trim()

  if (!normalized || !isRemoteHttpUrl(normalized)) {
    return null
  }

  try {
    return new URL(normalized).toString()
  }
  catch {
    return null
  }
}

function buildUniqueResourceList(urls: string[]): BootstrapResourceItem[] {
  const resourceMap = new Map<string, BootstrapResourceItem>()

  urls.forEach((url) => {
    const normalized = url.trim()

    if (!normalized || resourceMap.has(normalized)) {
      return
    }

    resourceMap.set(normalized, {
      url: normalized,
      isRemote: isRemoteHttpUrl(normalized),
    })
  })

  return Array.from(resourceMap.values())
}

function collectLocalImageUrls(): string[] {
  return [
    ...Object.values(AVATAR_ASSETS_BY_CHARACTER_ID),
    ...Object.values(PORTRAIT_ASSETS_BY_CHARACTER_ID),
    ...Object.values(STATUS_EFFECT_ICON_ASSETS),
    ...Object.values(ARENA_BACKGROUND_IMAGES),
    ...Object.values(SKILL_ICON_ASSETS),
  ]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .filter((url) => !isRemoteHttpUrl(url))
}

function collectManifestRemoteImageUrls(): string[] {
  const remoteUrls: string[] = []
  const imageGroups = [
    assetManifest.avatars,
    assetManifest.portraits,
    assetManifest.statusEffectIcons,
    assetManifest.skillIcons,
  ]

  imageGroups.forEach((group) => {
    Object.values(group).forEach((rawUrl) => {
      const remoteUrl = toManifestRemoteHttpUrl(rawUrl)

      if (!remoteUrl) {
        return
      }

      remoteUrls.push(remoteUrl)
    })
  })

  Object.values(ARENA_BACKGROUND_IMAGES).forEach((url) => {
    if (isRemoteHttpUrl(url)) {
      remoteUrls.push(url)
    }
  })

  return remoteUrls
}

function collectSoundEffectUrls(): string[] {
  return Object.values(SOUND_EFFECT_ASSETS_BY_KEY)
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
}

export function buildBootstrapTaskCatalog(): BootstrapTaskDefinition[] {
  const localImageResources = buildUniqueResourceList(collectLocalImageUrls())
  const remoteImageResources = buildUniqueResourceList(collectManifestRemoteImageUrls())
  const soundEffectResources = buildUniqueResourceList(collectSoundEffectUrls())

  return [
    {
      id: 'local-images',
      labelKey: 'loading.tasks.localImages',
      kind: 'image',
      resources: localImageResources,
    },
    {
      id: 'remote-images',
      labelKey: 'loading.tasks.remoteImages',
      kind: 'image',
      resources: remoteImageResources,
    },
    {
      id: 'sound-effects',
      labelKey: 'loading.tasks.soundEffects',
      kind: 'audio',
      resources: soundEffectResources,
    },
    {
      id: 'reserved-hint',
      labelKey: 'loading.tasks.reservedHint',
      detailKey: 'loading.tasks.reservedHintDetail',
      kind: 'placeholder',
      resources: [],
    },
  ]
}
