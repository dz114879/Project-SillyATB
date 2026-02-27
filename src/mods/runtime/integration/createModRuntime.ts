import type { BattleLogMeta } from '@/domain/battle/types'

import {
  createModLogger,
  type ModLogger,
} from '../logger'
import type {
  ModSetupContext,
  ModTeardown,
  ModRegistryApi,
  ValidatedMod,
} from '../types'

interface CreateModRuntimeOptions {
  mods: ValidatedMod[]
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  logger?: ModLogger
  registries: ModRegistryApi
}

interface RegisteredModTeardown {
  modId: string
  teardown: ModTeardown
}

export interface ModRuntime {
  setup: () => void
  teardown: () => void
  isSetup: () => boolean
  getLoadedModIds: () => string[]
}

export function createModRuntime(options: CreateModRuntimeOptions): ModRuntime {
  const logger = options.logger ?? createModLogger({
    appendSystemLog: options.appendSystemLog,
  })

  let hasSetup = false
  const teardowns: RegisteredModTeardown[] = []

  const createSetupContext = (mod: ValidatedMod): {
    context: ModSetupContext
    teardownRegistrations: ModTeardown
  } => {
    const registrationTeardowns: ModTeardown[] = []

    const source = {
      modId: mod.manifest.id,
      modVersion: mod.manifest.version,
    }

    const teardownRegistrations = () => {
      for (let index = registrationTeardowns.length - 1; index >= 0; index -= 1) {
        try {
          registrationTeardowns[index]()
        }
        catch (error) {
          logger.error(`撤销 mod 注册失败：${mod.manifest.id}`, error)
          logger.system(`撤销 mod 注册失败：${mod.manifest.id}`)
        }
      }

      registrationTeardowns.length = 0
    }

    const context: ModSetupContext = {
      manifest: mod.manifest,
      appendSystemLog: options.appendSystemLog,
      log: (level, message, error) => {
        const nextMessage = `[${mod.manifest.id}] ${message}`
        logger.log(level, nextMessage, error)

        if (level !== 'info') {
          logger.system(nextMessage)
        }
      },
      registerCustomEffectExecutor: (executorId, executor, registerOptions) => {
        const registerResult = options.registries.customEffectExecutor.register(executorId, executor, {
          ...registerOptions,
          source,
        })

        if (registerResult.status === 'skipped') {
          context.log('warn', `注册 custom effect executor "${executorId}" 被跳过：已存在且 override=false。`)
          return
        }

        if (registerResult.status === 'overridden') {
          const previousSource = registerResult.previousEntry?.source
          const previousLabel = previousSource
            ? `${previousSource.modId}@${previousSource.modVersion}`
            : 'unknown-source'

          context.log('warn', `custom effect executor "${executorId}" 已覆盖前一个注册（来自 ${previousLabel}）。`)
        }

        registrationTeardowns.push(registerResult.unregister)
      },
      registerCommandRule: (ruleId, rule, registerOptions) => {
        const registerResult = options.registries.commandRule.register(ruleId, rule, {
          ...registerOptions,
          source,
        })

        if (registerResult.status === 'skipped') {
          context.log('warn', `注册 command rule "${ruleId}" 被跳过：已存在且 override=false。`)
          return
        }

        registrationTeardowns.push(registerResult.unregister)
      },
      registerAttackOutcomeRule: (ruleId, rule, registerOptions) => {
        const registerResult = options.registries.attackOutcomeRule.register(ruleId, rule, {
          ...registerOptions,
          source,
        })

        if (registerResult.status === 'skipped') {
          context.log('warn', `注册 attack outcome rule "${ruleId}" 被跳过：已存在且 override=false。`)
          return
        }

        registrationTeardowns.push(registerResult.unregister)
      },
      registerTickSystem: (systemId, system, registerOptions) => {
        const registerResult = options.registries.tickSystem.register(systemId, system, {
          ...registerOptions,
          source,
        })

        if (registerResult.status === 'skipped') {
          context.log('warn', `注册 tick system "${systemId}" 被跳过：已存在且 override=false。`)
          return
        }

        registrationTeardowns.push(registerResult.unregister)
      },
    }

    return {
      context,
      teardownRegistrations,
    }
  }

  return {
    setup() {
      if (hasSetup) {
        return
      }

      hasSetup = true

      for (const mod of options.mods) {
        const modLabel = `${mod.manifest.id}@${mod.manifest.version}`
        const setupScope = createSetupContext(mod)

        try {
          const teardown = mod.mod.setup(setupScope.context)

          teardowns.push({
            modId: mod.manifest.id,
            teardown: () => {
              try {
                if (typeof teardown === 'function') {
                  teardown()
                }
              }
              finally {
                setupScope.teardownRegistrations()
              }
            },
          })

          logger.info(`mod setup 完成：${modLabel}`)
        }
        catch (error) {
          try {
            setupScope.teardownRegistrations()
          }
          catch (rollbackError) {
            logger.error(`mod setup 失败后的回滚也失败：${modLabel}`, rollbackError)
            logger.system(`mod setup 失败后的回滚也失败：${modLabel}`)
          }

          logger.error(`mod setup 失败，已跳过：${modLabel}`, error)
          logger.system(`mod setup 失败，已跳过：${modLabel}`)
        }
      }
    },
    teardown() {
      if (!hasSetup) {
        return
      }

      hasSetup = false

      for (let index = teardowns.length - 1; index >= 0; index -= 1) {
        const item = teardowns[index]

        try {
          item.teardown()
        }
        catch (error) {
          logger.error(`mod teardown 失败：${item.modId}`, error)
          logger.system(`mod teardown 失败：${item.modId}`)
        }
      }

      teardowns.length = 0
    },
    isSetup() {
      return hasSetup
    },
    getLoadedModIds() {
      return options.mods.map((mod) => mod.manifest.id)
    },
  }
}
