import type {
  SkillEffectPerTargetResult,
} from '../../../../domain/battle/types'
import { resolveForcedMovePosition } from '../../../systems/positionSystem'
import {
  emitDistanceChangedIfNeeded,
  enqueueEscapeCastInterruptsByDistance,
} from '../../../systems/escape/escapeDistanceGuard'
import {
  createEffectResultError,
  createMoveEnemyResolvedResult,
  createMoveResolvedResult,
  createMoveSelfResolvedResult,
} from '../resultFactory'
import {
  createStepResolvedMetadata,
  type EffectExecutor,
} from './types'
import {
  resolveMoveDistanceDelta,
  resolveNearestOpponent,
} from './shared'

export const executeMoveSelfEffect: EffectExecutor = (payload) => {
  const {
    event,
    context,
    session,
    caster,
    effect,
    runtimePayload,
  } = payload
  const distanceDelta = resolveMoveDistanceDelta(effect, runtimePayload)
  const opponent = resolveNearestOpponent(context.participants, caster)

  if (!opponent) {
    return {
      kind: 'resolved',
      result: createMoveSelfResolvedResult(effect.id, [
        {
          targetId: caster.id,
          success: false,
          error: createEffectResultError('opponent_not_found', `${caster.name} 未找到可用于位移参照的对手。`),
        },
      ]),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  const moveResult = resolveForcedMovePosition(caster, opponent, distanceDelta)
  caster.position = moveResult.to
  const beforeDistance = Math.abs(moveResult.from - opponent.position)
  const afterDistance = Math.abs(moveResult.to - opponent.position)
  const hookEvent = emitDistanceChangedIfNeeded({
    currentTick: event.tick,
    source: 'forced_move',
    left: caster,
    right: opponent,
    beforeDistance,
    afterDistance,
    createEvent: context.createEvent,
    emitHook: context.emitHook,
    enqueueEvent: context.enqueueEvent,
    sourceEvent: event,
  })

  if (hookEvent) {
    enqueueEscapeCastInterruptsByDistance({
      currentTick: event.tick,
      source: 'forced_move',
      left: caster,
      right: opponent,
      beforeDistance,
      afterDistance,
      createEvent: context.createEvent,
      emitHook: context.emitHook,
      enqueueEvent: context.enqueueEvent,
      sourceEvent: hookEvent,
    })
  }

  return {
    kind: 'resolved',
    result: createMoveSelfResolvedResult(effect.id, [
      {
        targetId: caster.id,
        success: true,
        amount: Math.abs(moveResult.to - moveResult.from),
        data: {
          requestedDelta: moveResult.requestedDelta,
          appliedDelta: moveResult.appliedDelta,
          from: moveResult.from,
          to: moveResult.to,
        },
      },
    ]),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

function executeMoveEnemyOrMove(
  payload: Parameters<EffectExecutor>[0],
  strictEnemyOnly: boolean,
) {
  const {
    event,
    context,
    session,
    caster,
    effect,
    runtimePayload,
    targetIds,
  } = payload

  const perTarget: SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; from: number; to: number }>[] = []
  const distanceDelta = resolveMoveDistanceDelta(effect, runtimePayload)

  for (const targetId of targetIds) {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('target_not_available', `目标 ${targetId} 当前不可用。`),
      })
      continue
    }

    if (strictEnemyOnly && target.role === caster.role) {
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('target_not_enemy', `${target.name} 与施法者同阵营，无法执行 moveEnemy。`),
      })
      continue
    }

    if (target.id === caster.id) {
      perTarget.push({
        targetId,
        success: false,
        error: createEffectResultError('target_invalid', '目标不能是施法者自身。'),
      })
      continue
    }

    const moveResult = resolveForcedMovePosition(target, caster, distanceDelta)
    target.position = moveResult.to
    const beforeDistance = Math.abs(moveResult.from - caster.position)
    const afterDistance = Math.abs(moveResult.to - caster.position)
    const hookEvent = emitDistanceChangedIfNeeded({
      currentTick: event.tick,
      source: 'forced_move',
      left: target,
      right: caster,
      beforeDistance,
      afterDistance,
      createEvent: context.createEvent,
      emitHook: context.emitHook,
      enqueueEvent: context.enqueueEvent,
      sourceEvent: event,
    })

    if (hookEvent) {
      enqueueEscapeCastInterruptsByDistance({
        currentTick: event.tick,
        source: 'forced_move',
        left: target,
        right: caster,
        beforeDistance,
        afterDistance,
        createEvent: context.createEvent,
        emitHook: context.emitHook,
        enqueueEvent: context.enqueueEvent,
        sourceEvent: hookEvent,
      })
    }
    perTarget.push({
      targetId,
      success: true,
      amount: Math.abs(moveResult.to - moveResult.from),
      data: {
        requestedDelta: moveResult.requestedDelta,
        appliedDelta: moveResult.appliedDelta,
        from: moveResult.from,
        to: moveResult.to,
      },
    })
  }

  if (effect.type === 'move') {
    return {
      kind: 'resolved' as const,
      result: createMoveResolvedResult(effect.id, perTarget.map((entry) => {
        if (!entry.success) {
          return {
            targetId: entry.targetId,
            success: false as const,
            error: entry.error,
          }
        }

        if (!entry.data) {
          return {
            targetId: entry.targetId,
            success: false as const,
            error: createEffectResultError('move_failed', '位移失败。'),
          }
        }

        return {
          targetId: entry.targetId,
          success: true as const,
          amount: entry.amount,
          data: {
            distance: entry.data.appliedDelta,
          },
        }
      })),
      metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
    }
  }

  return {
    kind: 'resolved' as const,
    result: createMoveEnemyResolvedResult(effect.id, perTarget),
    metadata: createStepResolvedMetadata(session.stepIndex, effect.id),
  }
}

export const executeMoveEnemyEffect: EffectExecutor = (payload) => executeMoveEnemyOrMove(payload, true)

export const executeMoveEffect: EffectExecutor = (payload) => executeMoveEnemyOrMove(payload, false)
