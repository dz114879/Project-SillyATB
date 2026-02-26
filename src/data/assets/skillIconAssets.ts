import { assetManifest } from '@/customData/assets'
import type { SkillId } from '@/domain/battle/types'

import { normalizeAssetUrl } from './assetUrl'

const skillIconModules = import.meta.glob('/src/assets/skills/**/*.{png,jpg,jpeg,webp,avif,gif,svg}', {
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

  Object.keys(skillIconModules).forEach((assetPath) => {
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

interface SkillIconBuildResult {
  localIconAssetsById: Record<string, string>
  manifestIconAssetsById: Record<string, string>
  defaultIconUrl: string | null
  duplicateAssetPathsById: Record<string, string[]>
  defaultIconAssetPaths: string[]
}

function warnInvalidManifestSkillIconKey(manifestKey: string): void {
  if (!import.meta.env.DEV) {
    return
  }

  console.warn(`[skillIconAssets] assetManifest.skillIcons 的 key="${manifestKey}" 非法，已忽略。`)
}

function buildSkillIconAssets(): SkillIconBuildResult {
  const assetPathsByFileName = collectAssetPathsByFileName()
  const localIconAssetsById: Record<string, string> = {}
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

    localIconAssetsById[fileNameWithoutExtension] = skillIconModules[assetPaths[0]]
  })

  const localDefaultIconUrl = defaultIconAssetPaths.length === 1
    ? skillIconModules[defaultIconAssetPaths[0]]
    : null

  const manifestIconAssetsById: Record<string, string> = {}
  let manifestDefaultIconUrl: string | null = null

  Object.entries(assetManifest.skillIcons).forEach(([manifestKey, rawAssetUrl]) => {
    const normalizedAssetUrl = normalizeAssetUrl(rawAssetUrl, {
      source: `assetManifest.skillIcons.${manifestKey}`,
    })

    if (!normalizedAssetUrl) {
      return
    }

    if (manifestKey === 'default_icon') {
      manifestDefaultIconUrl = normalizedAssetUrl
      return
    }

    const normalizedSkillIconId = manifestKey.trim()

    if (!normalizedSkillIconId) {
      warnInvalidManifestSkillIconKey(manifestKey)
      return
    }

    manifestIconAssetsById[normalizedSkillIconId] = normalizedAssetUrl
  })

  return {
    localIconAssetsById,
    manifestIconAssetsById,
    defaultIconUrl: manifestDefaultIconUrl ?? localDefaultIconUrl,
    duplicateAssetPathsById,
    defaultIconAssetPaths,
  }
}

function warnSkillIconIssues(buildResult: SkillIconBuildResult): void {
  if (!import.meta.env.DEV) {
    return
  }

  if (!buildResult.defaultIconUrl) {
    console.warn('[skillIconAssets] 未找到有效 default_icon（本地或 manifest），缺图时将回退为文字占位。')
  }

  if (buildResult.defaultIconAssetPaths.length > 1) {
    console.warn(
      '[skillIconAssets] 找到多个本地 default_icon.*，请清理重复文件；若 manifest 提供 default_icon，将以 manifest 为准。候选路径：',
      buildResult.defaultIconAssetPaths,
    )
  }

  Object.entries(buildResult.duplicateAssetPathsById).forEach(([skillIconId, assetPaths]) => {
    console.warn(
      `[skillIconAssets] 技能图标命名冲突："${skillIconId}" 匹配到多个文件，已回退 default_icon / 文字占位。候选路径：`,
      assetPaths,
    )
  })
}

function normalizeSkillIconId(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const normalizedValue = value.trim()

  return normalizedValue.length > 0 ? normalizedValue : null
}

const skillIconBuildResult = buildSkillIconAssets()

warnSkillIconIssues(skillIconBuildResult)

const LOCAL_SKILL_ICON_ASSETS = Object.freeze(skillIconBuildResult.localIconAssetsById)
const MANIFEST_SKILL_ICON_ASSETS = Object.freeze(skillIconBuildResult.manifestIconAssetsById)
const DEFAULT_SKILL_ICON_URL = skillIconBuildResult.defaultIconUrl

export const SKILL_ICON_ASSETS: Readonly<Record<string, string>> = Object.freeze({
  ...LOCAL_SKILL_ICON_ASSETS,
  ...MANIFEST_SKILL_ICON_ASSETS,
})

export function resolveSkillIcon(skillId: SkillId, iconId?: string | null): string | null {
  const normalizedIconId = normalizeSkillIconId(iconId)

  if (normalizedIconId && MANIFEST_SKILL_ICON_ASSETS[normalizedIconId]) {
    return MANIFEST_SKILL_ICON_ASSETS[normalizedIconId]
  }

  const normalizedSkillId = normalizeSkillIconId(skillId)

  if (normalizedSkillId && MANIFEST_SKILL_ICON_ASSETS[normalizedSkillId]) {
    return MANIFEST_SKILL_ICON_ASSETS[normalizedSkillId]
  }

  if (normalizedIconId && LOCAL_SKILL_ICON_ASSETS[normalizedIconId]) {
    return LOCAL_SKILL_ICON_ASSETS[normalizedIconId]
  }

  if (normalizedSkillId && LOCAL_SKILL_ICON_ASSETS[normalizedSkillId]) {
    return LOCAL_SKILL_ICON_ASSETS[normalizedSkillId]
  }

  return DEFAULT_SKILL_ICON_URL
}
