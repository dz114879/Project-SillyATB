import { assetManifest } from '@/customData/assets'

import { normalizeAssetUrl } from './assetUrl'

const arenaBackgroundModules = import.meta.glob('/src/assets/arenaBackgroundImage/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>

function getFileNameWithoutExtension(assetPath: string): string {
  const fileName = assetPath.split('/').pop() ?? ''

  if (!fileName.includes('.')) {
    return fileName
  }

  return fileName.split('.').slice(0, -1).join('.')
}

function warnDuplicateArenaBackgroundId(id: string, sources: string[]): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(
    `[arenaBackgroundAssets] 背景 ID "${id}" 出现重复定义，后者将覆盖前者。来源：`,
    sources,
  )
}

function warnInvalidArenaBackgroundId(rawId: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[arenaBackgroundAssets] 自定义背景 ID 非法（空字符串），已忽略："${rawId}"`)
}

function buildArenaBackgroundImages(): Record<string, string> {
  const imagesById: Record<string, string> = {}
  const sourcesById: Record<string, string[]> = {}

  Object.entries(arenaBackgroundModules)
    .sort(([leftPath], [rightPath]) => leftPath.localeCompare(rightPath))
    .forEach(([assetPath, assetUrl]) => {
      const id = getFileNameWithoutExtension(assetPath).trim()

      if (!id) {
        return
      }

      const source = `local:${assetPath}`
      const existingSources = sourcesById[id] ?? []
      const nextSources = [...existingSources, source]
      sourcesById[id] = nextSources

      if (existingSources.length > 0) {
        warnDuplicateArenaBackgroundId(id, nextSources)
      }

      imagesById[id] = assetUrl
    })

  Object.entries(assetManifest.arenaBackgroundImages).forEach(([manifestId, rawAssetUrl]) => {
    const id = manifestId.trim()

    if (!id) {
      warnInvalidArenaBackgroundId(manifestId)
      return
    }

    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.arenaBackgroundImages.${manifestId}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    const source = `manifest:${manifestId}`
    const existingSources = sourcesById[id] ?? []
    const nextSources = [...existingSources, source]
    sourcesById[id] = nextSources

    if (existingSources.length > 0) {
      warnDuplicateArenaBackgroundId(id, nextSources)
    }

    imagesById[id] = normalizedAssetUrl
  })

  return imagesById
}

export const ARENA_BACKGROUND_IMAGES: Readonly<Record<string, string>> = Object.freeze(buildArenaBackgroundImages())

export function resolveArenaBackgroundImage(id: string): string | null {
  const normalizedId = id.trim()

  if (!normalizedId) {
    return null
  }

  return ARENA_BACKGROUND_IMAGES[normalizedId] ?? null
}
