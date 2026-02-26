import { assetManifest } from '@/customData/assets'
import { getAllStatusEffectIds } from '@/data/registry'
import type { StatusEffectId } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

const statusEffectIconModules = import.meta.glob('/src/assets/status-effects/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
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

  Object.keys(statusEffectIconModules).forEach((assetPath) => {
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

interface StatusEffectIconBuildResult {
  iconAssetsById: Partial<Record<StatusEffectId, string>>
  defaultIconUrl: string | null
  duplicateAssetPathsById: Record<string, string[]>
  defaultIconAssetPaths: string[]
  missingCommonStatusEffectIds: StatusEffectId[]
}

function warnInvalidManifestStatusEffectIconKey(manifestKey: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[statusEffectIconAssets] assetManifest.statusEffectIcons 的 key="${manifestKey}" 非法，已忽略。`)
}

function buildStatusEffectIconAssets(): StatusEffectIconBuildResult {
  const assetPathsByFileName = collectAssetPathsByFileName()
  const iconAssetsById: Partial<Record<StatusEffectId, string>> = {}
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

    iconAssetsById[fileNameWithoutExtension as StatusEffectId] = statusEffectIconModules[assetPaths[0]]
  })

  const localDefaultIconUrl = defaultIconAssetPaths.length === 1
    ? statusEffectIconModules[defaultIconAssetPaths[0]]
    : null

  let manifestDefaultIconUrl: string | null = null

  Object.entries(assetManifest.statusEffectIcons).forEach(([manifestKey, rawAssetUrl]) => {
    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.statusEffectIcons.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    if (manifestKey === 'default_icon') {
      manifestDefaultIconUrl = normalizedAssetUrl
      return
    }

    const normalizedStatusEffectId = manifestKey.trim()

    if (!normalizedStatusEffectId) {
      warnInvalidManifestStatusEffectIconKey(manifestKey)
      return
    }

    iconAssetsById[normalizedStatusEffectId as StatusEffectId] = normalizedAssetUrl
  })

  const missingRegisteredStatusEffectIds = getAllStatusEffectIds().filter(
    (statusEffectId) => !Object.prototype.hasOwnProperty.call(iconAssetsById, statusEffectId as StatusEffectId),
  )

  return {
    iconAssetsById,
    defaultIconUrl: manifestDefaultIconUrl ?? localDefaultIconUrl,
    duplicateAssetPathsById,
    defaultIconAssetPaths,
    missingCommonStatusEffectIds: missingRegisteredStatusEffectIds as StatusEffectId[],
  }
}

function warnStatusEffectIconIssues(buildResult: StatusEffectIconBuildResult): void {
  if (!import.meta.env.DEV) {
    return
  }

  if (!buildResult.defaultIconUrl) {
    console.warn('[statusEffectIconAssets] 未找到有效 default_icon（本地或 manifest），缺图时将回退为文字占位。')
  }

  if (buildResult.defaultIconAssetPaths.length > 1) {
    console.warn(
      '[statusEffectIconAssets] 找到多个本地 default_icon.*，请清理重复文件；若 manifest 提供 default_icon，将以 manifest 为准。候选路径：',
      buildResult.defaultIconAssetPaths,
    )
  }

  Object.entries(buildResult.duplicateAssetPathsById).forEach(([statusEffectId, assetPaths]) => {
    console.warn(
      `[statusEffectIconAssets] 状态图标命名冲突："${statusEffectId}" 匹配到多个文件，已回退 default_icon / 文字占位。候选路径：`,
      assetPaths,
    )
  })

  if (buildResult.missingCommonStatusEffectIds.length > 0) {
    console.warn(
      '[statusEffectIconAssets] 以下公共状态未找到严格同名图标（本地 + manifest），将回退 default_icon / 文字占位：',
      buildResult.missingCommonStatusEffectIds,
    )
  }
}

const statusEffectIconBuildResult = buildStatusEffectIconAssets()

warnStatusEffectIconIssues(statusEffectIconBuildResult)

export const STATUS_EFFECT_ICON_ASSETS: Readonly<Partial<Record<StatusEffectId, string>>> = Object.freeze(
  statusEffectIconBuildResult.iconAssetsById,
)

const DEFAULT_STATUS_EFFECT_ICON_URL = statusEffectIconBuildResult.defaultIconUrl

export function resolveStatusEffectIcon(statusEffectId: StatusEffectId): string | null {
  return STATUS_EFFECT_ICON_ASSETS[statusEffectId] ?? DEFAULT_STATUS_EFFECT_ICON_URL
}
