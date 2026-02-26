import type { BattleEventType } from '../enums'

import type {
  BattleEventId,
  CharacterId,
  SkillId,
} from './base'

export interface BattleEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  id: BattleEventId
  type: BattleEventType
  tick: number
  actorId: CharacterId
  targetIds: CharacterId[]
  skillId?: SkillId
  payload?: TPayload
}

export type BattleLogType = BattleEventType | 'System'

export type BattleLogLevel = 'normal' | 'debug'

export interface BattleLogMeta {
  level?: BattleLogLevel
  topic?: string
  relatedStatusVisible?: boolean
}

export interface BattleLogEntry extends BattleLogMeta {
  tick: number
  message: string
  type?: BattleLogType
  eventId?: BattleEventId
}
