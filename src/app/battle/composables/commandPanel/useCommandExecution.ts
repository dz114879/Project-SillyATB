import type { BattlePhase } from '@/domain/battle/enums'
import type {
  Character,
  IssueCommandPayload,
  Skill,
} from '@/domain/battle/types'

import {
  requiresManualSkillTarget,
} from '../skillAvailability'
import type { RuntimeCommandValidator } from '../skillAvailability'
import { getSkillDisabledReason } from './useCommandPanelAvailability'
import { resolveSkillTargetIds } from './useCommandPanelTargeting'

export interface CommandExecutionContext {
  player: Character | null
  participants: Character[]
  phase: BattlePhase
  isPaused: boolean
  allowIssueWhenNotReady: boolean
  validateCommand?: RuntimeCommandValidator
  t: (key: string, params?: Record<string, string | number>) => string
}

export interface CommandExecutionResult {
  success: boolean
  disabledReason: string | null
  hintMessage: string | null
  fallbackMessage: string | null
  selectedTargetId: number | null
  issuePayload: IssueCommandPayload | null
}

export function executeCommandForSkill(
  skill: Skill,
  context: CommandExecutionContext,
): CommandExecutionResult {
  const disabledReason = getSkillDisabledReason(skill, {
    player: context.player,
    participants: context.participants,
    phase: context.phase,
    isPaused: context.isPaused,
    allowIssueWhenNotReady: context.allowIssueWhenNotReady,
    validateCommand: context.validateCommand,
    t: context.t,
  })

  if (disabledReason) {
    return {
      success: false,
      disabledReason,
      hintMessage: disabledReason,
      fallbackMessage: null,
      selectedTargetId: null,
      issuePayload: null,
    }
  }

  if (!context.player) {
    return {
      success: false,
      disabledReason: null,
      hintMessage: context.t('hints.noPlayer'),
      fallbackMessage: null,
      selectedTargetId: null,
      issuePayload: null,
    }
  }

  const targetResolution = resolveSkillTargetIds(skill, context.player, {
    participants: context.participants,
    t: context.t,
  })

  if (targetResolution.targetIds === null) {
    return {
      success: false,
      disabledReason: null,
      hintMessage: context.t('hints.noTarget'),
      fallbackMessage: null,
      selectedTargetId: null,
      issuePayload: null,
    }
  }

  const selectedTargetId = requiresManualSkillTarget(skill.targetType)
    ? targetResolution.targetIds[0] ?? null
    : null

  return {
    success: true,
    disabledReason: null,
    hintMessage: null,
    fallbackMessage: targetResolution.fallbackMessage,
    selectedTargetId,
    issuePayload: {
      casterId: context.player.id,
      skillId: skill.id,
      targetIds: targetResolution.targetIds,
      source: 'player',
    },
  }
}
