import type { BattleLogMeta, StatusEffect } from '../domain/battle/types'
import {
  BATTLE_LOG_TOPIC_AI_NO_SKILL_STANDBY,
  BATTLE_LOG_TOPIC_DEBUG_STATUS_APPLIER,
  BATTLE_LOG_TOPIC_DEBUG_STATUS_EDITOR,
  BATTLE_LOG_TOPIC_DEBUG_STAT_MODIFIER,
  BATTLE_LOG_TOPIC_STATUS_HIDDEN_RELATED,
} from '../domain/battle/logTopics'

export const AI_NO_SKILL_STANDBY_LOG_META: BattleLogMeta = {
  level: 'debug',
  topic: BATTLE_LOG_TOPIC_AI_NO_SKILL_STANDBY,
}

export const DEBUG_STATUS_APPLIER_LOG_META: BattleLogMeta = {
  level: 'debug',
  topic: BATTLE_LOG_TOPIC_DEBUG_STATUS_APPLIER,
}

export const DEBUG_STATUS_EDITOR_LOG_META: BattleLogMeta = {
  level: 'debug',
  topic: BATTLE_LOG_TOPIC_DEBUG_STATUS_EDITOR,
}

export const DEBUG_STAT_MODIFIER_LOG_META: BattleLogMeta = {
  level: 'debug',
  topic: BATTLE_LOG_TOPIC_DEBUG_STAT_MODIFIER,
}

export function createHiddenStatusLogMeta(
  ...statusEffects: Array<Pick<StatusEffect, 'visible'> | null | undefined>
): BattleLogMeta | undefined {
  const hasHiddenStatus = statusEffects.some((statusEffect) => statusEffect?.visible === false)

  if (!hasHiddenStatus) {
    return undefined
  }

  return {
    level: 'debug',
    topic: BATTLE_LOG_TOPIC_STATUS_HIDDEN_RELATED,
    relatedStatusVisible: false,
  }
}
