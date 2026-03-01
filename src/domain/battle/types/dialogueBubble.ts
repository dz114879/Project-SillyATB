import type {
  SkillId,
  TagMatchMode,
} from './base'

export type SkillMatchRule =
  | {
    type: 'specificSkill'
    skillId: SkillId
  }
  | {
    type: 'skillId'
    skillIds: SkillId[]
  }
  | {
    type: 'skillTag'
    tags: string[]
    matchMode?: TagMatchMode
  }

export interface DialogueTriggerChanceConfig {
  battleStart?: number
  random?: number
  onCastStart?: number
  onHitTaken?: number
}

export interface SkillTriggeredLines {
  rule: SkillMatchRule
  lines: string[]
}

export interface CharacterDialogueBubbleConfig {
  battleStart?: string[]
  random?: string[]
  onCastStart?: SkillTriggeredLines[]
  onHitTaken?: SkillTriggeredLines[]
  triggerChance?: DialogueTriggerChanceConfig
}
