import type {
  DiscoveredMod,
  ModManifest,
  NormalizedModManifest,
  ValidatedMod,
} from '../types'

export interface ValidateManifestResult {
  validMods: ValidatedMod[]
  warnings: string[]
  errors: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readRequiredString(
  value: unknown,
  fieldName: keyof Pick<ModManifest, 'id' | 'version' | 'apiVersion'>,
  sourcePath: string,
  errors: string[],
): string | null {
  if (typeof value !== 'string') {
    errors.push(`[mod-loader] "${sourcePath}" 的 manifest.${fieldName} 必须是非空字符串。`)
    return null
  }

  const normalizedValue = value.trim()

  if (!normalizedValue) {
    errors.push(`[mod-loader] "${sourcePath}" 的 manifest.${fieldName} 不能为空字符串。`)
    return null
  }

  return normalizedValue
}

function normalizeDependsOn(
  rawDependsOn: unknown,
  sourcePath: string,
  modId: string,
  warnings: string[],
  errors: string[],
): string[] | null {
  if (rawDependsOn === undefined) {
    return []
  }

  if (!Array.isArray(rawDependsOn)) {
    errors.push(`[mod-loader] "${sourcePath}" 的 manifest.dependsOn 必须是字符串数组。`)
    return null
  }

  const normalizedDependsOn: string[] = []
  const seen = new Set<string>()

  for (const depId of rawDependsOn) {
    if (typeof depId !== 'string') {
      errors.push(`[mod-loader] "${sourcePath}" 的 manifest.dependsOn 存在非字符串依赖。`)
      return null
    }

    const normalizedDepId = depId.trim()

    if (!normalizedDepId) {
      errors.push(`[mod-loader] "${sourcePath}" 的 manifest.dependsOn 不允许空字符串。`)
      return null
    }

    if (normalizedDepId === modId) {
      errors.push(`[mod-loader] mod "${modId}" 在 "${sourcePath}" 的 dependsOn 不能依赖自己。`)
      return null
    }

    if (seen.has(normalizedDepId)) {
      warnings.push(`[mod-loader] mod "${modId}" 在 "${sourcePath}" 中重复声明依赖 "${normalizedDepId}"，已自动去重。`)
      continue
    }

    seen.add(normalizedDepId)
    normalizedDependsOn.push(normalizedDepId)
  }

  return normalizedDependsOn
}

function normalizeManifest(
  sourcePath: string,
  manifest: Record<string, unknown>,
  warnings: string[],
  errors: string[],
): NormalizedModManifest | null {
  const id = readRequiredString(manifest.id, 'id', sourcePath, errors)
  const version = readRequiredString(manifest.version, 'version', sourcePath, errors)
  const apiVersion = readRequiredString(manifest.apiVersion, 'apiVersion', sourcePath, errors)

  if (!id || !version || !apiVersion) {
    return null
  }

  const orderRaw = manifest.order
  let order = 0

  if (orderRaw !== undefined) {
    if (typeof orderRaw !== 'number' || !Number.isFinite(orderRaw)) {
      errors.push(`[mod-loader] mod "${id}" 的 manifest.order 必须是有限数字。来源：${sourcePath}`)
      return null
    }

    order = orderRaw
  }

  const dependsOn = normalizeDependsOn(manifest.dependsOn, sourcePath, id, warnings, errors)

  if (!dependsOn) {
    return null
  }

  return {
    ...(manifest as unknown as ModManifest),
    id,
    version,
    apiVersion,
    order,
    dependsOn,
  }
}

export function validateManifest(discoveredMods: DiscoveredMod[]): ValidateManifestResult {
  const warnings: string[] = []
  const errors: string[] = []
  const candidates: ValidatedMod[] = []

  for (const discoveredMod of discoveredMods) {
    const {
      sourcePath,
      mod,
    } = discoveredMod

    if (!isRecord(mod)) {
      errors.push(`[mod-loader] "${sourcePath}" 的 mod 导出必须是对象。`)
      continue
    }

    if (!isRecord(mod.manifest)) {
      errors.push(`[mod-loader] "${sourcePath}" 缺少合法的 manifest 对象。`)
      continue
    }

    if (typeof mod.setup !== 'function') {
      errors.push(`[mod-loader] "${sourcePath}" 的 mod.setup 必须是函数。`)
      continue
    }

    const normalizedManifest = normalizeManifest(sourcePath, mod.manifest, warnings, errors)

    if (!normalizedManifest) {
      continue
    }

    candidates.push({
      sourcePath,
      mod,
      manifest: normalizedManifest,
    })
  }

  const sourcesById = new Map<string, string[]>()

  for (const candidate of candidates) {
    const sourceList = sourcesById.get(candidate.manifest.id) ?? []
    sourceList.push(candidate.sourcePath)
    sourcesById.set(candidate.manifest.id, sourceList)
  }

  const duplicateIds = new Set<string>()

  for (const [modId, sourceList] of sourcesById.entries()) {
    if (sourceList.length <= 1) {
      continue
    }

    duplicateIds.add(modId)
    errors.push(`[mod-loader] 发现重复 mod id "${modId}"：${sourceList.join(', ')}`)
  }

  return {
    validMods: candidates.filter((candidate) => !duplicateIds.has(candidate.manifest.id)),
    warnings,
    errors,
  }
}
