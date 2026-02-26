import { createModLogger } from './logger'
import { buildModLoadPlan } from './loader/buildModLoadPlan'
import { discoverMods } from './loader/discoverMods'
import type { ModLoadPlan } from './types'

const logger = createModLogger({
  prefix: '[mod-loader]',
})

function formatModEntry(modLoadPlan: ModLoadPlan): string[] {
  return modLoadPlan.sortedMods.map((mod, index) => {
    const {
      id,
      order,
      version,
    } = mod.manifest

    return `${index + 1}. ${id}@${version} (order=${order})`
  })
}

function logDefaultModLoadPlan(modLoadPlan: ModLoadPlan): void {
  for (const warning of modLoadPlan.warnings) {
    logger.warn(warning)
  }

  for (const error of modLoadPlan.errors) {
    logger.error(error)
  }

  if (!import.meta.env.DEV) {
    return
  }

  logger.debug(
    `mod 发现结果：${modLoadPlan.discoveredMods.length} 个入口，${modLoadPlan.sortedMods.length} 个可加载。`,
    modLoadPlan.discoveredMods.map((mod) => mod.sourcePath),
  )

  logger.debug('mod 加载顺序（order asc -> id asc + dependsOn 约束）：', formatModEntry(modLoadPlan))
}

const discovery = discoverMods()

export const defaultModLoadPlan = buildModLoadPlan({
  discoveredMods: discovery.mods,
  warnings: discovery.warnings,
})

logDefaultModLoadPlan(defaultModLoadPlan)

export const defaultMods = defaultModLoadPlan.sortedMods.map((mod) => mod.mod)
