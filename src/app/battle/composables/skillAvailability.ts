import type { BattlePhase, SkillTargetType } from '@/domain/battle/enums'
import type { Character, Command, Skill } from '@/domain/battle/types'
import {
  resolveAvailableTargetsByType,
  validateSkillAvailabilityByCommandRules,
} from '@/engine/systems/commandSystem'
import type {
  CommandValidationResult,
  ValidateCommandOptions,
} from '@/engine/systems/commandSystem'

export type SkillAvailabilityCode =
  | 'ok'
  | 'no_player'
  | 'not_running'
  | 'paused'
  | 'caster_not_found'
  | 'caster_defeated'
  | 'invalid_state'
  | 'skill_not_found'
  | 'cooldown'
  | 'resource'
  | 'status_forbid_all_skill_cast'
  | 'status_forbid_skill_tags'
  | 'target_invalid'
  | 'mod_rule_blocked'
  | 'range_invalid'

export type RuntimeCommandValidator = (
  command: Command,
  options?: ValidateCommandOptions,
) => CommandValidationResult

export interface SkillAvailabilityContext {
  player: Character | null
  participants: Character[]
  phase: BattlePhase
  isPaused: boolean
  allowIssueWhenNotReady: boolean
  validateCommand?: RuntimeCommandValidator
}

export interface SkillAvailabilityResult {
  code: SkillAvailabilityCode
  reason?: string
}

export function requiresManualSkillTarget(targetType: SkillTargetType): boolean {
  return targetType === 'singleEnemy' || targetType === 'singleAlly'
}

export function resolveSkillTargetsByType(skill: Skill, player: Character, participants: Character[]): Character[] {
  return resolveAvailableTargetsByType(participants, player, skill.targetType)
}

export function getSkillAvailabilityResult(skill: Skill, context: SkillAvailabilityContext): SkillAvailabilityResult {
  if (!context.player) {
    return {
      code: 'no_player',
    }
  }

  if (context.phase !== 'running') {
    return {
      code: 'not_running',
    }
  }

  if (context.isPaused) {
    return {
      code: 'paused',
    }
  }

  const validationResult = context.validateCommand
    ? context.validateCommand(
        {
          casterId: context.player.id,
          skillId: skill.id,
          targetIds: resolveSkillTargetsByType(skill, context.player, context.participants).map((target) => target.id),
          issuedAtTick: 0,
          source: 'player',
        },
        {
          ignoreChargeState: context.allowIssueWhenNotReady,
        },
      )
    : validateSkillAvailabilityByCommandRules({
        participants: context.participants,
        caster: context.player,
        skill,
        ignoreChargeState: context.allowIssueWhenNotReady,
      })

  if (validationResult.ok) {
    return {
      code: 'ok',
    }
  }

  return {
    code: validationResult.code,
    reason: validationResult.reason,
  }
}

export function getSkillAvailabilityCode(skill: Skill, context: SkillAvailabilityContext): SkillAvailabilityCode {
  return getSkillAvailabilityResult(skill, context).code
}

export function hasAvailableSkill(context: SkillAvailabilityContext): boolean {
  if (!context.player) {
    return false
  }

  return context.player.skillList.some((skill) => {
    return getSkillAvailabilityCode(skill, context) === 'ok'
  })
}
