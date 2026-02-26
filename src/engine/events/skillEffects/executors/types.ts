import type {
  BattleEvent,
  CastSessionRuntimeRecord,
  Character,
  Skill,
  SkillEffect,
  SkillEffectResolvedResult,
} from '../../../../domain/battle/types'
import type { BattleEventHandlerContext } from '../../types'

export interface EffectExecutorPayload {
  event: BattleEvent
  context: BattleEventHandlerContext
  session: CastSessionRuntimeRecord
  caster: Character
  skill: Skill
  effect: SkillEffect
  runtimePayload: Record<string, unknown>
  targetIds: number[]
}

export interface EffectExecutionWaitingOutcome {
  kind: 'waiting'
  metadata: Record<string, unknown>
}

export interface EffectExecutionResolvedOutcome {
  kind: 'resolved'
  result: SkillEffectResolvedResult
  metadata: Record<string, unknown>
}

export type EffectExecutionOutcome = EffectExecutionWaitingOutcome | EffectExecutionResolvedOutcome

export type EffectExecutor = (payload: EffectExecutorPayload) => EffectExecutionOutcome

export function createStepResolvedMetadata(
  stepIndex: number,
  effectId: string,
  metadata: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    stepResolved: stepIndex,
    effectId,
    ...metadata,
  }
}

export function createStepWaitingMetadata(stepIndex: number, effectId: string): Record<string, unknown> {
  return createStepResolvedMetadata(stepIndex, effectId, {
    waiting: true,
  })
}
