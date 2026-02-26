import type {
  TickSystemPayload,
  TickSystemRegistry,
} from '../registry/tickSystemRegistry'
import type { ModLogger } from '../logger'

export type ModTickSystemRunner = (context: TickSystemPayload) => void

interface CreateModTickSystemRunnerOptions {
  tickSystemRegistry: TickSystemRegistry
  modLogger: ModLogger
}

export function createModTickSystemRunner(options: CreateModTickSystemRunnerOptions): ModTickSystemRunner {
  return (context) => {
    const entries = options.tickSystemRegistry.listEntries()

    for (const entry of entries) {
      try {
        entry.system(context)
      }
      catch (error) {
        const sourceLabel = entry.source
          ? `${entry.source.modId}@${entry.source.modVersion}`
          : 'unknown-source'

        options.modLogger.error(
          `执行 tick system "${entry.systemId}" 失败（来源：${sourceLabel}），已自动跳过。`,
          error,
        )
        options.modLogger.system(`执行 tick system "${entry.systemId}" 失败，已自动跳过。`)
      }
    }
  }
}
