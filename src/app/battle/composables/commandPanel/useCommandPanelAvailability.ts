import type { BattlePhase } from '@/domain/battle/enums'
import type {
  Character,
  Skill,
  SkillId,
} from '@/domain/battle/types'

import {
  getSkillAvailabilityResult,
  type RuntimeCommandValidator,
} from '../skillAvailability'

export interface CommandPanelAvailabilityContext {
  player: Character | null
  participants: Character[]
  phase: BattlePhase
  isPaused: boolean
  allowIssueWhenNotReady: boolean
  validateCommand?: RuntimeCommandValidator
  t: (key: string, params?: Record<string, string | number>) => string
}

export function getSkillDisabledReason(
  skill: Skill,
  context: CommandPanelAvailabilityContext,
): string | null {
  const availability = getSkillAvailabilityResult(skill, {
    player: context.player,
    participants: context.participants,
    phase: context.phase,
    isPaused: context.isPaused,
    allowIssueWhenNotReady: context.allowIssueWhenNotReady,
    validateCommand: context.validateCommand,
  })

  const availabilityCode = availability.code

  if (availabilityCode === 'ok') {
    return null
  }

  if (availabilityCode === 'no_player') {
    return context.t('hints.noPlayer')
  }

  if (availabilityCode === 'not_running') {
    return context.t('hints.notRunning')
  }

  if (availabilityCode === 'paused') {
    return context.t('hints.paused')
  }

  if (availabilityCode === 'invalid_state' && context.player) {
    return availability.reason ?? context.t('hints.notReady', { state: context.t(`chargeState.${context.player.chargeState}`) })
  }

  if (availabilityCode === 'cooldown' && context.player) {
    const cooldownRemaining = context.player.cooldownMap[skill.id] ?? 0
    return context.t('hints.cooldown', { tick: cooldownRemaining })
  }

  if (availabilityCode === 'resource') {
    return availability.reason ?? context.t('hints.resourceInsufficient')
  }

  if (availabilityCode === 'status_forbid_all_skill_cast') {
    return availability.reason ?? context.t('hints.statusForbidAllSkillCast')
  }

  if (availabilityCode === 'status_forbid_skill_tags') {
    return availability.reason ?? context.t('hints.statusForbidSkillTags')
  }

  if (availabilityCode === 'target_invalid') {
    return context.t('hints.noTarget')
  }

  if (availabilityCode === 'range_invalid') {
    return availability.reason ?? context.t('hints.rangeInvalid')
  }

  if (availabilityCode === 'skill_not_found') {
    return availability.reason ?? context.t('hints.skillNotFound')
  }

  if (availabilityCode === 'mod_rule_blocked') {
    return availability.reason ?? context.t('hints.modRuleBlocked')
  }

  if (availabilityCode === 'caster_defeated') {
    return availability.reason ?? context.t('hints.casterDefeated')
  }

  if (availabilityCode === 'caster_not_found') {
    return availability.reason ?? context.t('hints.noPlayer')
  }

  return availability.reason ?? context.t('common.unknown')
}

export function buildSkillDisabledReasonMap(
  skills: Skill[],
  context: CommandPanelAvailabilityContext,
): Map<SkillId, string | null> {
  const reasonMap = new Map<SkillId, string | null>()

  for (const skill of skills) {
    reasonMap.set(skill.id, getSkillDisabledReason(skill, context))
  }

  return reasonMap
}
