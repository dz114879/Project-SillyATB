import type {
  AtbMod,
  DiscoveredMod,
} from '../types'

export interface DiscoverModsResult {
  mods: DiscoveredMod[]
  warnings: string[]
}

const modEntryModules = import.meta.glob('/src/mods/**/index.ts', {
  eager: true,
}) as Record<string, unknown>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function resolveModuleExport(rawModule: unknown): unknown {
  if (!isRecord(rawModule)) {
    return rawModule
  }

  if ('default' in rawModule) {
    return rawModule.default
  }

  if ('mod' in rawModule) {
    return rawModule.mod
  }

  return rawModule
}

export function discoverMods(): DiscoverModsResult {
  const warnings: string[] = []
  const mods: DiscoveredMod[] = []

  Object.entries(modEntryModules)
    .sort(([leftPath], [rightPath]) => leftPath.localeCompare(rightPath))
    .forEach(([sourcePath, rawModule]) => {
      if (sourcePath.includes('/src/mods/runtime/')) {
        return
      }

      const resolvedExport = resolveModuleExport(rawModule)

      if (!isRecord(resolvedExport) || !('manifest' in resolvedExport)) {
        warnings.push(`[mod-loader] 忽略 "${sourcePath}"：未找到有效 mod 导出（需 default 导出 AtbMod）。`)
        return
      }

      mods.push({
        sourcePath,
        mod: resolvedExport as unknown as AtbMod,
      })
    })

  return {
    mods,
    warnings,
  }
}
