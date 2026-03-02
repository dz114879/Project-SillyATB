import type {
  BattleLogMeta,
  Character,
  Command,
  FieldState,
  Skill,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import { validateCommand } from '../systems/commandSystem'
import type {
  CommandValidationResult,
  ValidateCommandContext,
  ValidateCommandOptions,
} from '../systems/commandSystem'
import { resolveDefaultTargetIds } from '../systems/skillSystem'

type RuntimeValidateCommand = (context: ValidateCommandContext, options?: ValidateCommandOptions) => CommandValidationResult

export interface IssueEnemyAiCommandOptions {
  participants: Character[]
  caster: Character
  skill: Skill
  currentTick: number
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
  upsertPendingCommand: (command: Command) => void
  appendLog: (message: string, meta?: BattleLogMeta) => void
  validateCommand?: RuntimeValidateCommand
}

export interface IssueEnemyAiCommandResult {
  ok: boolean
  command: Command
  validation: CommandValidationResult
  primaryTargetId: number | null
}

export function issueEnemyAiSkillCommand(options: IssueEnemyAiCommandOptions): IssueEnemyAiCommandResult {
  const targetIds = resolveDefaultTargetIds(options.participants, options.caster, options.skill)

  const command: Command = {
    casterId: options.caster.id,
    skillId: options.skill.id,
    targetIds,
    issuedAtTick: options.currentTick,
    source: 'ai',
  }

  const commandValidator = options.validateCommand ?? validateCommand
  const validation = commandValidator({
    participants: options.participants,
    command,
    fieldState: options.fieldState,
    getSettingValue: options.getSettingValue,
  })

  if (!validation.ok) {
    return {
      ok: false,
      command,
      validation,
      primaryTargetId: targetIds[0] ?? null,
    }
  }

  options.upsertPendingCommand(command)
  options.appendLog(`${options.caster.name}（AI）下达指令：${options.skill.name}。`)

  return {
    ok: true,
    command,
    validation,
    primaryTargetId: targetIds[0] ?? null,
  }
}
