import type {
  FieldDurationType,
  FieldState,
  SkillEffectResultError,
} from '@/domain/battle/types'
import { getFieldEffectById, getStatusEffectById } from '@/data/registry'
import {
  createCustomResolvedResult,
  createEffectResultError,
} from '@/engine/events/skillEffects/resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from '@/engine/events/skillEffects/executors/types'

export const MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID = 'mod.fieldEffect.applyFieldState'

const DEFAULT_FIELD_EFFECT_ID = 'emerald_domain'
const DEFAULT_DURATION_TYPE: FieldDurationType = 'tick'
const DEFAULT_REMAINING_TICK = 4

function readStringPayload(payload: Record<string, unknown>, key: string, fallback: string): string {
  const rawValue = payload[key]

  if (typeof rawValue !== 'string') {
    return fallback
  }

  const normalizedValue = rawValue.trim()

  return normalizedValue.length > 0 ? normalizedValue : fallback
}

function readDurationTypePayload(payload: Record<string, unknown>): FieldDurationType {
  const rawDurationType = payload.durationType

  if (rawDurationType === 'infinite') {
    return 'infinite'
  }

  return DEFAULT_DURATION_TYPE
}

function readRemainingPayload(payload: Record<string, unknown>, durationType: FieldDurationType): number {
  if (durationType === 'infinite') {
    return -1
  }

  const rawRemaining = payload.remaining

  if (typeof rawRemaining !== 'number' || !Number.isFinite(rawRemaining)) {
    return DEFAULT_REMAINING_TICK
  }

  return Math.max(1, Math.trunc(rawRemaining))
}

function readTagsPayload(payload: Record<string, unknown>): string[] | undefined {
  const rawTags = payload.tags

  if (!Array.isArray(rawTags)) {
    return undefined
  }

  const normalizedTags = rawTags
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)

  return normalizedTags.length > 0 ? normalizedTags : undefined
}

function buildInvalidPayloadOutcome(payload: Parameters<EffectExecutor>[0], error: SkillEffectResultError) {
  payload.context.appendSystemLog(`场地设置失败：${error.detail}`)

  return {
    kind: 'resolved' as const,
    result: createCustomResolvedResult(payload.effect.id, [], false, error, {
      executorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
    }),
    metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
      customExecutorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      error: error.code,
    }),
  }
}

function buildFieldState(payload: Parameters<EffectExecutor>[0]): FieldState | SkillEffectResultError {
  const durationType = readDurationTypePayload(payload.runtimePayload)
  const fieldEffectId = readStringPayload(
    payload.runtimePayload,
    'effectId',
    readStringPayload(payload.runtimePayload, 'fieldId', DEFAULT_FIELD_EFFECT_ID),
  )
  const definition = getFieldEffectById(fieldEffectId)

  if (!definition) {
    return createEffectResultError(
      'invalid_field_state_payload',
      `未找到场地效果定义：${fieldEffectId}`,
    )
  }

  const statusTemplate = definition.type === 'status'
    ? getStatusEffectById(definition.statusEffectId)
    : null
  const remaining = readRemainingPayload(payload.runtimePayload, durationType)
  const shouldTrackPeriodic = Boolean(statusTemplate?.periodic)

  const fieldState: FieldState = {
    id: fieldEffectId,
    effectId: fieldEffectId,
    name: definition.name,
    iconId: definition.iconId ?? fieldEffectId,
    durationType,
    remaining,
    initialRemaining: durationType === 'tick' ? remaining : undefined,
    periodicTickCounterByTargetId: shouldTrackPeriodic ? {} : undefined,
    sourceCharacterId: payload.caster.id,
    sourceSkillId: payload.skill.id,
    tags: readTagsPayload(payload.runtimePayload),
    flavorDescription: definition.flavorDescription,
    detailDescription: definition.detailDescription,
  }

  return fieldState
}

export const executeModFieldEffectApplyFieldState: EffectExecutor = (payload) => {
  const nextFieldState = buildFieldState(payload)

  if ('code' in nextFieldState) {
    return buildInvalidPayloadOutcome(payload, nextFieldState)
  }

  const setResult = payload.context.setFieldState(nextFieldState)

  if (setResult.replaced && setResult.previous) {
    payload.context.appendSystemLog(
      `${payload.caster.name} 施放 ${payload.skill.name}：场地 ${setResult.previous.name} -> ${nextFieldState.name}。`,
      { topic: 'field.state' },
    )
  }
  else {
    payload.context.appendSystemLog(
      `${payload.caster.name} 施放 ${payload.skill.name}：场地设置为 ${nextFieldState.name}。`,
      { topic: 'field.state' },
    )
  }

  const perTarget = [{
    targetId: payload.caster.id,
    success: true as const,
    data: {
      fieldStateId: nextFieldState.id,
      fieldStateName: nextFieldState.name,
      durationType: nextFieldState.durationType,
      remaining: nextFieldState.remaining,
      replaced: setResult.replaced,
      previousFieldStateId: setResult.previous?.id,
    },
  }]

  return {
    kind: 'resolved' as const,
    result: createCustomResolvedResult(payload.effect.id, perTarget, true, undefined, {
      executorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      fieldStateId: nextFieldState.id,
      replaced: setResult.replaced,
    }),
    metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
      customExecutorId: MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      fieldStateId: nextFieldState.id,
      replaced: setResult.replaced,
    }),
  }
}
