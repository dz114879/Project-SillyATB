import type { Character, Skill } from '../../../domain/battle/types'
import { calculateEffectiveDistance, resolveAvailableTargetsByType } from './targeting'
import { validateCommand } from './runner'
import type {
  CommandValidationResult,
  ValidateSkillAvailabilityByCommandRulesContext,
} from './types'

export function resolvePreviewTargetIds(participants: Character[], caster: Character, skill: Skill): number[] {
  if (skill.targetType === 'none') {
    return []
  }

  if (skill.targetType === 'self') {
    return [caster.id]
  }

  const candidates = resolveAvailableTargetsByType(participants, caster, skill.targetType)

  if (candidates.length === 0) {
    return []
  }

  if (skill.targetType === 'singleEnemy' || skill.targetType === 'singleAlly') {
    const sortedCandidates = [...candidates].sort((left, right) => {
      const leftDistance = calculateEffectiveDistance(caster, left)
      const rightDistance = calculateEffectiveDistance(caster, right)

      if (leftDistance !== rightDistance) {
        return leftDistance - rightDistance
      }

      return left.id - right.id
    })

    const selected = sortedCandidates[0]
    return selected ? [selected.id] : []
  }

  return candidates.map((candidate) => candidate.id)
}

export function validateSkillAvailabilityByCommandRules(
  context: ValidateSkillAvailabilityByCommandRulesContext,
): CommandValidationResult {
  const previewTargetIds = resolvePreviewTargetIds(context.participants, context.caster, context.skill)

  return validateCommand(
    {
      participants: context.participants,
      command: {
        casterId: context.caster.id,
        skillId: context.skill.id,
        targetIds: previewTargetIds,
        issuedAtTick: 0,
        source: 'player',
      },
      fieldState: context.fieldState,
      getSettingValue: context.getSettingValue,
    },
    {
      ignoreChargeState: context.ignoreChargeState,
    },
  )
}
