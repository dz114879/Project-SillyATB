import { GAUGE_MAX } from '../../domain/battle/constants'
import { matchTagsByRule } from '../../domain/battle/tagMatch'
import type {
  Character,
  Command,
  FieldState,
  Skill,
  StatusEffect,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import {
  validateCommand,
} from '../systems/commandSystem'
import { validateCooldown, validateResourceCost } from '../systems/command/costAndCooldown'
import { collectEffectSourcesForParticipantWithField } from '../systems/effects/effectSources'

import { resolveDefaultTargetIds } from '../systems/skillSystem'

export type SelectionAvailabilityCode =
  | 'ok'
  | 'skill_not_found'
  | 'cooldown'
  | 'resource'
  | 'status_forbid_all_skill_cast'
  | 'status_forbid_skill_tags'

export interface SelectionAvailabilityResult {
  ok: boolean
  code: SelectionAvailabilityCode
  reason?: string
}

export interface CastabilityNowResult {
  command: Command
  validation: ReturnType<typeof validateCommand>
}

function getActionGaugeGain(caster: Character): number {
  return Math.max(1, Math.round(caster.computedStats.SPD))
}

export function estimateTicksToNextReady(caster: Character): number {
  const gaugeGain = getActionGaugeGain(caster)

  if (caster.chargeState === 'ready') {
    return Math.ceil(GAUGE_MAX / gaugeGain)
  }

  if (caster.chargeState === 'charging') {
    const remainingGauge = Math.max(0, GAUGE_MAX - Math.max(0, Math.floor(caster.actionGauge)))
    return Math.ceil(remainingGauge / gaugeGain)
  }

  return Math.ceil(GAUGE_MAX / gaugeGain)
}

function estimateStatusControlClearTicks(statusEffect: StatusEffect): number {
  if (statusEffect.durationType === 'tick') {
    return Math.max(0, Math.floor(statusEffect.duration))
  }

  return Number.POSITIVE_INFINITY
}

function estimateFieldControlClearTicks(fieldState: FieldState | null | undefined): number {
  if (fieldState?.durationType !== 'tick') {
    return Number.POSITIVE_INFINITY
  }

  return Math.max(0, Math.floor(fieldState.remaining))
}

function willStatusControlClearBeforeNextReady(caster: Character, statusEffect: StatusEffect): boolean {
  const ticksToNextReady = estimateTicksToNextReady(caster)
  const ticksToClear = estimateStatusControlClearTicks(statusEffect)
  return ticksToClear <= ticksToNextReady
}

function willFieldControlClearBeforeNextReady(caster: Character, fieldState?: FieldState | null): boolean {
  const ticksToNextReady = estimateTicksToNextReady(caster)
  const ticksToClear = estimateFieldControlClearTicks(fieldState)
  return ticksToClear <= ticksToNextReady
}

function resolveStatusControlSelectionBlock(
  caster: Character,
  skill: Skill,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): SelectionAvailabilityResult {
  const sources = collectEffectSourcesForParticipantWithField({
    participant: caster,
    fieldState,
    getSettingValue,
  })

  for (const source of sources) {
    if (source.stackCount <= 0) {
      continue
    }

    const control = source.control

    if (!control) {
      continue
    }

    if (control.forbidAllSkillCast) {
      const willClear = source.type === 'status' && source.originStatusEffect
        ? willStatusControlClearBeforeNextReady(caster, source.originStatusEffect)
        : willFieldControlClearBeforeNextReady(caster, fieldState)

      if (willClear) {
        continue
      }

      return {
        ok: false,
        code: 'status_forbid_all_skill_cast',
        reason: `${caster.name} 受 ${source.sourceName} 影响，当前无法施放技能。`,
      }
    }

    if (!matchTagsByRule(skill.tags, control.forbidSkillTags)) {
      continue
    }

    const willClear = source.type === 'status' && source.originStatusEffect
      ? willStatusControlClearBeforeNextReady(caster, source.originStatusEffect)
      : willFieldControlClearBeforeNextReady(caster, fieldState)

    if (willClear) {
      continue
    }

    return {
      ok: false,
      code: 'status_forbid_skill_tags',
      reason: `${caster.name} 受 ${source.sourceName} 影响，无法施放标签为 [${skill.tags.join(', ')}] 的技能。`,
    }
  }

  return {
    ok: true,
    code: 'ok',
  }
}

export function resolveSelectionAvailability(
  caster: Character,
  skill: Skill,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): SelectionAvailabilityResult {
  const learnedSkill = caster.skillList.find((item) => item.id === skill.id)

  if (!learnedSkill) {
    return {
      ok: false,
      code: 'skill_not_found',
      reason: `${caster.name} 未学习技能 ${skill.id}`,
    }
  }

  const cooldownFailure = validateCooldown(caster, skill)

  if (cooldownFailure) {
    return {
      ok: false,
      code: 'cooldown',
      reason: cooldownFailure.reason,
    }
  }

  const resourceFailure = validateResourceCost(caster, skill)

  if (resourceFailure) {
    return {
      ok: false,
      code: 'resource',
      reason: resourceFailure.reason,
    }
  }

  return resolveStatusControlSelectionBlock(caster, skill, fieldState, getSettingValue)
}

export function resolveCastabilityNow(
  participants: Character[],
  caster: Character,
  skill: Skill,
  currentTick: number,
  fieldState?: FieldState | null,
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): CastabilityNowResult {
  const targetIds = resolveDefaultTargetIds(participants, caster, skill)

  const command: Command = {
    casterId: caster.id,
    skillId: skill.id,
    targetIds,
    issuedAtTick: currentTick,
    source: 'ai',
  }

  return {
    command,
    validation: validateCommand({
      participants,
      command,
      fieldState,
      getSettingValue,
    }),
  }
}
