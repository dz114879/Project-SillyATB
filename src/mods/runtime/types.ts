import type { BattleLogMeta, FieldEffectDefinition, Skill, StatusEffect } from '@/domain/battle/types'
import type {
  CommandRuleRegistry,
  ModCommandRule,
  RegisterCommandRuleOptions,
} from './registry/commandRuleRegistry'
import type {
  AttackOutcomeRule,
  AttackOutcomeRuleRegistry,
  RegisterAttackOutcomeRuleOptions,
} from './registry/attackOutcomeRuleRegistry'
import type {
  CustomEffectExecutor,
  CustomEffectExecutorRegistry,
  RegisterCustomEffectExecutorOptions,
} from './registry/customEffectExecutorRegistry'
import type {
  ModTickSystem,
  RegisterTickSystemOptions,
  TickSystemRegistry,
} from './registry/tickSystemRegistry'

export const MOD_RUNTIME_API_VERSION = '1'

export interface ModRegistryApi {
  customEffectExecutor: CustomEffectExecutorRegistry
  commandRule: CommandRuleRegistry
  tickSystem: TickSystemRegistry
  attackOutcomeRule: AttackOutcomeRuleRegistry
}

export interface ModManifest {
  id: string
  version: string
  apiVersion: string
  order?: number
  dependsOn?: string[]
  name?: string
  description?: string
}

export interface NormalizedModManifest extends Omit<ModManifest, 'order' | 'dependsOn'> {
  order: number
  dependsOn: string[]
}

export type ModLogLevel = 'info' | 'warn' | 'error'

export interface ModDataBlock<T> {
  mode: 'append'
  items: T[]
}

export interface ModDataExtensions {
  skills?: ModDataBlock<Skill>
  statusEffects?: ModDataBlock<StatusEffect>
  fieldEffects?: ModDataBlock<FieldEffectDefinition>
}

export interface ModSetupContext {
  readonly manifest: NormalizedModManifest
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  log: (level: ModLogLevel, message: string, error?: unknown) => void
  registerCustomEffectExecutor: (
    executorId: string,
    executor: CustomEffectExecutor,
    options?: Omit<RegisterCustomEffectExecutorOptions, 'source'>,
  ) => void
  registerCommandRule: (
    ruleId: string,
    rule: ModCommandRule,
    options?: Omit<RegisterCommandRuleOptions, 'source'>,
  ) => void
  registerAttackOutcomeRule: (
    ruleId: string,
    rule: AttackOutcomeRule,
    options?: Omit<RegisterAttackOutcomeRuleOptions, 'source'>,
  ) => void
  registerTickSystem: (
    systemId: string,
    system: ModTickSystem,
    options?: Omit<RegisterTickSystemOptions, 'source'>,
  ) => void
}

export type ModTeardown = () => void

export interface AtbMod {
  manifest: ModManifest
  setup: (context: ModSetupContext) => void | ModTeardown
  data?: ModDataExtensions
}

export interface DiscoveredMod {
  sourcePath: string
  mod: AtbMod
}

export interface ValidatedMod {
  sourcePath: string
  mod: AtbMod
  manifest: NormalizedModManifest
}

export interface ModLoadPlan {
  discoveredMods: DiscoveredMod[]
  validatedMods: ValidatedMod[]
  sortedMods: ValidatedMod[]
  warnings: string[]
  errors: string[]
}
