import { assetManifest } from '@/customData/assets'
import type { FieldEffectId } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

const fieldEffectIconModules = import.meta.glob('/src/assets/field-effects/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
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

function collectAssetPathsByFileName(): Record<string, string[]> {
  const result: Record<string, string[]> = {}

  Object.keys(fieldEffectIconModules).forEach((assetPath) => {
    const fileNameWithoutExtension = getFileNameWithoutExtension(assetPath)

    if (!fileNameWithoutExtension) {
      return
    }

    if (!result[fileNameWithoutExtension]) {
      result[fileNameWithoutExtension] = []
    }

    result[fileNameWithoutExtension].push(assetPath)
  })

  Object.values(result).forEach((assetPaths) => {
    assetPaths.sort()
  })

  return result
}

interface FieldEffectIconBuildResult {
  iconAssetsById: Record<string, string>
  defaultIconUrl: string | null
  duplicateAssetPathsById: Record<string, string[]>
  defaultIconAssetPaths: string[]
}

function warnInvalidManifestFieldEffectIconKey(manifestKey: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[fieldEffectIconAssets] assetManifest.fieldEffectIcons 的 key="${manifestKey}" 非法，已忽略。`)
}

function buildFieldEffectIconAssets(): FieldEffectIconBuildResult {
  const assetPathsByFileName = collectAssetPathsByFileName()
  const iconAssetsById: Record<string, string> = {}
  const duplicateAssetPathsById: Record<string, string[]> = {}
  const defaultIconAssetPaths = assetPathsByFileName.default_icon ?? []

  Object.entries(assetPathsByFileName).forEach(([fileNameWithoutExtension, assetPaths]) => {
    if (fileNameWithoutExtension === 'default_icon') {
      return
    }

    if (assetPaths.length > 1) {
      duplicateAssetPathsById[fileNameWithoutExtension] = assetPaths
      return
    }

    iconAssetsById[fileNameWithoutExtension] = fieldEffectIconModules[assetPaths[0]]
  })

  const localDefaultIconUrl = defaultIconAssetPaths.length === 1
    ? fieldEffectIconModules[defaultIconAssetPaths[0]]
    : null

  let manifestDefaultIconUrl: string | null = null

  Object.entries(assetManifest.fieldEffectIcons).forEach(([manifestKey, rawAssetUrl]) => {
    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.fieldEffectIcons.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    if (manifestKey === 'default_icon') {
      manifestDefaultIconUrl = normalizedAssetUrl
      return
    }

    const normalizedFieldEffectIconId = manifestKey.trim()

    if (!normalizedFieldEffectIconId) {
      warnInvalidManifestFieldEffectIconKey(manifestKey)
      return
    }

    iconAssetsById[normalizedFieldEffectIconId] = normalizedAssetUrl
  })

  return {
    iconAssetsById,
    defaultIconUrl: manifestDefaultIconUrl ?? localDefaultIconUrl,
    duplicateAssetPathsById,
    defaultIconAssetPaths,
  }
}

function warnFieldEffectIconIssues(buildResult: FieldEffectIconBuildResult): void {
  if (!import.meta.env.DEV) {
    return
  }

  if (!buildResult.defaultIconUrl) {
    console.warn('[fieldEffectIconAssets] 未找到有效 default_icon（本地或 manifest），缺图时将回退为文字占位。')
  }

  if (buildResult.defaultIconAssetPaths.length > 1) {
    console.warn(
      '[fieldEffectIconAssets] 找到多个本地 default_icon.*，请清理重复文件；若 manifest 提供 default_icon，将以 manifest 为准。候选路径：',
      buildResult.defaultIconAssetPaths,
    )
  }

  Object.entries(buildResult.duplicateAssetPathsById).forEach(([fieldEffectIconId, assetPaths]) => {
    console.warn(
      `[fieldEffectIconAssets] 场地图标命名冲突："${fieldEffectIconId}" 匹配到多个文件，已回退 default_icon / 文字占位。候选路径：`,
      assetPaths,
    )
  })
}

const fieldEffectIconBuildResult = buildFieldEffectIconAssets()

warnFieldEffectIconIssues(fieldEffectIconBuildResult)

export const FIELD_EFFECT_ICON_ASSETS: Readonly<Record<string, string>> = Object.freeze(
  fieldEffectIconBuildResult.iconAssetsById,
)

const DEFAULT_FIELD_EFFECT_ICON_URL = fieldEffectIconBuildResult.defaultIconUrl

function normalizeFieldEffectIconId(fieldEffectIconId: string | null | undefined): string | null {
  if (typeof fieldEffectIconId !== 'string') {
    return null
  }

  const normalizedFieldEffectIconId = fieldEffectIconId.trim()

  return normalizedFieldEffectIconId.length > 0 ? normalizedFieldEffectIconId : null
}

export function resolveFieldEffectIcon(fieldEffectId: FieldEffectId | null | undefined, iconId?: string | null): string | null {
  const normalizedIconId = normalizeFieldEffectIconId(iconId)

  if (normalizedIconId && FIELD_EFFECT_ICON_ASSETS[normalizedIconId]) {
    return FIELD_EFFECT_ICON_ASSETS[normalizedIconId]
  }

  const normalizedFieldEffectId = normalizeFieldEffectIconId(fieldEffectId)

  if (normalizedFieldEffectId && FIELD_EFFECT_ICON_ASSETS[normalizedFieldEffectId]) {
    return FIELD_EFFECT_ICON_ASSETS[normalizedFieldEffectId]
  }

  return DEFAULT_FIELD_EFFECT_ICON_URL
}
