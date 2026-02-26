import type {
  FieldDurationType,
  FieldState,
  SkillEffectResultError,
} from '@/domain/battle/types'
import {
  createCustomResolvedResult,
  createEffectResultError,
} from '@/engine/events/skillEffects/resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from '@/engine/events/skillEffects/executors/types'

export const DEMO_APPLY_FIELD_STATE_EXECUTOR_ID = 'demo.applyFieldState'

const DEFAULT_FIELD_ID = 'demo_field_state'
const DEFAULT_FIELD_NAME = '示例场地'
const DEFAULT_ICON_ID = 'default_icon'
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

function readOptionalStringPayload(payload: Record<string, unknown>, key: string): string | undefined {
  const rawValue = payload[key]

  if (typeof rawValue !== 'string') {
    return undefined
  }

  const normalizedValue = rawValue.trim()

  return normalizedValue.length > 0 ? normalizedValue : undefined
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
      executorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
    }),
    metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
      customExecutorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      error: error.code,
    }),
  }
}

function buildFieldState(payload: Parameters<EffectExecutor>[0]): FieldState | SkillEffectResultError {
  const durationType = readDurationTypePayload(payload.runtimePayload)
  const fieldId = readStringPayload(payload.runtimePayload, 'fieldId', DEFAULT_FIELD_ID)
  const fieldName = readStringPayload(payload.runtimePayload, 'fieldName', DEFAULT_FIELD_NAME)
  const iconId = readStringPayload(payload.runtimePayload, 'iconId', DEFAULT_ICON_ID)

  if (!fieldId || !fieldName || !iconId) {
    return createEffectResultError('invalid_field_state_payload', 'fieldId / fieldName / iconId 不能为空。')
  }

  const fieldState: FieldState = {
    id: fieldId,
    name: fieldName,
    iconId,
    durationType,
    remaining: readRemainingPayload(payload.runtimePayload, durationType),
    sourceCharacterId: payload.caster.id,
    sourceSkillId: payload.skill.id,
    tags: readTagsPayload(payload.runtimePayload),
    flavorDescription: readOptionalStringPayload(payload.runtimePayload, 'flavorDescription'),
    detailDescription: readOptionalStringPayload(payload.runtimePayload, 'detailDescription'),
  }

  return fieldState
}

export const executeDemoApplyFieldState: EffectExecutor = (payload) => {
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
      executorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      fieldStateId: nextFieldState.id,
      replaced: setResult.replaced,
    }),
    metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
      customExecutorId: DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      fieldStateId: nextFieldState.id,
      replaced: setResult.replaced,
    }),
  }
}
