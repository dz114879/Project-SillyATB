import type { Character, Command, Skill } from '../../../domain/battle/types'

export type CommandValidationCode =
  | 'ok'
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

export interface CommandValidationResult {
  code: CommandValidationCode
  ok: boolean
  reason?: string
  caster?: Character
  skill?: Skill
  targets?: Character[]
}

export interface ValidateCommandContext {
  participants: Character[]
  command: Command
}

export interface CommandTargetResolveResult {
  ok: boolean
  reason?: string
  targets: Character[]
}

export type CommandValidationFailureCode = Exclude<CommandValidationCode, 'ok'>

export interface CommandValidationFailure {
  code: CommandValidationFailureCode
  reason: string
}

export interface CommandValidationExecutionContext {
  participants: Character[]
  command: Command
  caster: Character | null
  skill: Skill | null
  targets: Character[]
}

export type CommandValidationRule = (context: CommandValidationExecutionContext) => CommandValidationFailure | null

export type EvaluateModCommandRules = (
  context: CommandValidationExecutionContext,
) => CommandValidationFailure | null

export interface ValidateSkillAvailabilityByCommandRulesContext {
  participants: Character[]
  caster: Character
  skill: Skill
  ignoreChargeState?: boolean
}

export interface ValidateCommandOptions {
  ignoreChargeState?: boolean
  evaluateModCommandRules?: EvaluateModCommandRules
}
