import type {
  AnimState,
  ChargeState,
  CombatRole,
} from '../enums'

import type {
  CharacterId,
  SkillId,
} from './base'
import type {
  Command,
  Skill,
} from './skill'
import type { StatusEffect } from './status'
import type {
  EnemyCastAiConfig,
  EnemyCastAiConfigOverride,
} from './ai'
import type { CharacterDialogueBubbleConfig } from './dialogueBubble'

export interface CharacterAssets {
  avatar?: string
  portrait?: string
  sprite?: string
}

export interface CharacterBaseStats {
  maxHP: number
  maxMP: number
  SPD: number
  ATK: number
  DEF: number
  AGI: number
  HIT: number
  reach: number
  moveSpeed: number
  defenseEfficiency: number
}

export type CharacterComputedStats = CharacterBaseStats

export interface Character {
  id: CharacterId
  name: string
  role: CombatRole
  assets: CharacterAssets
  flavorDescription?: string
  baseStats: CharacterBaseStats
  computedStats: CharacterComputedStats
  HP: number
  MP: number
  actionGauge: number
  moveGauge: number
  moveGaugeReadySinceTick: number | null
  castGauge: number
  chargeState: ChargeState
  size: number
  position: number
  targetRange: number
  isMoving: boolean
  animState: AnimState
  isDefeated: boolean
  isInterrupted: boolean
  isInvincible: boolean
  cooldownMap: Record<SkillId, number>
  recoveryRemainingTick: number
  skillList: Skill[]
  entryAutoCastSkillIds: SkillId[]
  currentCommand: Command | null
  dialogueBubble?: CharacterDialogueBubbleConfig
  castSessionId: string | null
  statusEffects: StatusEffect[]
  ai: EnemyCastAiConfig | null
}

export interface CharacterTemplateBase {
  id: CharacterId
  name: string
  role: CombatRole
  assets?: CharacterAssets
  flavorDescription?: string
  baseStats: CharacterBaseStats
  size: number
  position: number
  targetRange: number
  skillIds: SkillId[]
  entryAutoCastSkillIds?: SkillId[]
  dialogueBubble?: CharacterDialogueBubbleConfig
}

export interface AllyCharacterTemplate extends CharacterTemplateBase {
  role: 'ally'
}

export interface EnemyCharacterTemplate extends CharacterTemplateBase {
  role: 'enemy'
  ai: EnemyCastAiConfig | EnemyCastAiConfigOverride
}
