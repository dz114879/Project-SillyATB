import { assetManifest } from '@/customData/assets'
import type { SoundEffectKey } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

const soundEffectModules = import.meta.glob('/src/assets/sound-effects/**/*.{wav,mp3,ogg,m4a,webm}', {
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

function warnDuplicateLocalSoundEffectKey(key: string, assetPaths: string[]): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[soundEffectAssets] 本地音效 key="${key}" 命中多个文件，将优先使用排序后的首个资源。候选路径：`, assetPaths)
}

function buildSoundEffectMap(): Record<string, string> {
  const assetPathsByKey: Record<string, string[]> = {}

  Object.entries(soundEffectModules).forEach(([assetPath]) => {
    const key = getFileNameWithoutExtension(assetPath)

    if (!key) {
      return
    }

    if (!assetPathsByKey[key]) {
      assetPathsByKey[key] = []
    }

    assetPathsByKey[key].push(assetPath)
  })

  const result: Record<string, string> = {}

  Object.entries(assetPathsByKey).forEach(([key, assetPaths]) => {
    assetPaths.sort()

    if (assetPaths.length > 1) {
      warnDuplicateLocalSoundEffectKey(key, assetPaths)
    }

    result[key] = soundEffectModules[assetPaths[0]]
  })

  Object.entries(assetManifest.soundEffects).forEach(([manifestKey, rawAssetUrl]) => {
    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.soundEffects.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    result[manifestKey] = normalizedAssetUrl
  })

  return result
}

export const SOUND_EFFECT_ASSETS_BY_KEY: Readonly<Record<string, string>> = Object.freeze(buildSoundEffectMap())

export function resolveSoundEffect(key: SoundEffectKey): string | null {
  return SOUND_EFFECT_ASSETS_BY_KEY[key] ?? null
}
