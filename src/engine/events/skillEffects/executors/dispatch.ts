import type { SkillEffectType } from '../../../../domain/battle/enums'
import {
  createEffectFailureResult,
  createEffectResultError,
} from '../resultFactory'
import { executeAdjustActionGaugeEffect, executeAdjustMoveGaugeEffect } from './gaugeExecutors'
import { executeMoveEffect, executeMoveEnemyEffect, executeMoveSelfEffect } from './moveExecutors'
import { queueDamageEffect } from './queueDamageEffect'
import { queueHealEffect } from './queueHealEffect'
import { queueInterruptEffect } from './queueInterruptEffect'
import { executeForgetSkillEffect, executeLearnSkillEffect } from './skillMutationExecutors'
import {
  executeApplyStatusEffectExecutor,
  executeDispelStatusEffectExecutor,
  executeRemoveStatusEffectExecutor,
} from './statusExecutors'
import {
  createStepResolvedMetadata,
  type EffectExecutionOutcome,
  type EffectExecutor,
  type EffectExecutorPayload,
} from './types'

type BuiltinSkillEffectType = Exclude<SkillEffectType, 'custom'>

const EFFECT_EXECUTOR_MAP: Record<BuiltinSkillEffectType, EffectExecutor> = {
  damage: queueDamageEffect,
  heal: queueHealEffect,
  interrupt: queueInterruptEffect,
  moveSelf: executeMoveSelfEffect,
  moveEnemy: executeMoveEnemyEffect,
  move: executeMoveEffect,
  adjustActionGauge: executeAdjustActionGaugeEffect,
  adjustMoveGauge: executeAdjustMoveGaugeEffect,
  learnSkill: executeLearnSkillEffect,
  forgetSkill: executeForgetSkillEffect,
  applyStatus: executeApplyStatusEffectExecutor,
  removeStatus: executeRemoveStatusEffectExecutor,
  dispelStatus: executeDispelStatusEffectExecutor,
}

function resolveCustomExecutorId(payload: EffectExecutorPayload): string | null {
  const runtimeExecutorId = typeof payload.runtimePayload.executorId === 'string'
    ? payload.runtimePayload.executorId.trim()
    : ''

  if (runtimeExecutorId.length > 0) {
    return runtimeExecutorId
  }

  const effectExecutorId = typeof payload.effect.executorId === 'string'
    ? payload.effect.executorId.trim()
    : ''

  return effectExecutorId.length > 0 ? effectExecutorId : null
}

function resolveCustomExecutorFailure(
  payload: EffectExecutorPayload,
  executorId: string | null,
  errorCode: string,
  errorDetail: string,
): EffectExecutionOutcome {
  payload.context.appendSystemLog(errorDetail)

  return {
    kind: 'resolved',
    result: createEffectFailureResult(payload.effect, createEffectResultError(errorCode, errorDetail)),
    metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
      error: errorCode,
      customExecutorId: executorId,
    }),
  }
}

function dispatchCustomEffectExecution(payload: EffectExecutorPayload): EffectExecutionOutcome {
  const executorId = resolveCustomExecutorId(payload)

  if (!executorId) {
    return resolveCustomExecutorFailure(
      payload,
      null,
      'custom_executor_id_required',
      `技能 ${payload.skill.name} 的 custom effect ${payload.effect.id} 缺少 executorId。`,
    )
  }

  const customExecutor = payload.context.customEffectExecutorRegistry.get(executorId)

  if (!customExecutor) {
    return resolveCustomExecutorFailure(
      payload,
      executorId,
      'custom_executor_not_registered',
      `技能 ${payload.skill.name} 的 custom effect ${payload.effect.id} 找不到 executor "${executorId}"。`,
    )
  }

  try {
    return customExecutor(payload)
  }
  catch (error) {
    return resolveCustomExecutorFailure(
      payload,
      executorId,
      'custom_executor_runtime_error',
      `技能 ${payload.skill.name} 的 custom effect ${payload.effect.id} 执行失败：${String(error)}。`,
    )
  }
}

export function dispatchSkillEffectExecution(payload: EffectExecutorPayload): EffectExecutionOutcome {
  if (payload.effect.type === 'custom') {
    return dispatchCustomEffectExecution(payload)
  }

  const executor = EFFECT_EXECUTOR_MAP[payload.effect.type]

  if (!executor) {
    const fallbackResult = createEffectFailureResult(
      payload.effect,
      createEffectResultError('effect_not_implemented', `技能 ${payload.skill.name} 的效果 ${payload.effect.type} 暂未实现。`),
    )
    payload.context.appendSystemLog(`技能 ${payload.skill.name} 的效果 ${payload.effect.type} 暂未实现。`)

    return {
      kind: 'resolved',
      result: fallbackResult,
      metadata: createStepResolvedMetadata(payload.session.stepIndex, payload.effect.id, {
        error: 'effect_not_implemented',
      }),
    }
  }

  return executor(payload)
}
