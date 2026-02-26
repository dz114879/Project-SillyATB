import type {
  AdjustActionGaugeEffectResolvedResult,
  AdjustMoveGaugeEffectResolvedResult,
  ApplyStatusEffectResolvedResult,
  DamageEffectResolvedResult,
  DispelStatusEffectResolvedResult,
  ForgetSkillEffectResolvedResult,
  CustomEffectResolvedResult,
  HealEffectResolvedResult,
  InterruptEffectResolvedResult,
  LearnSkillEffectResolvedResult,
  MoveEnemyEffectResolvedResult,
  MoveEffectResolvedResult,
  MoveSelfEffectResolvedResult,
  RemoveStatusEffectResolvedResult,
  SkillId,
  SkillCastAggregateSummary,
  SkillEffect,
  SkillEffectPerTargetResult,
  SkillEffectResolvedResult,
  SkillEffectResult,
  SkillEffectResultError,
  SkillEffectResultSummary,
  StatusEffectId,
} from '../../../domain/battle/types'
import type { ChargeState } from '../../../domain/battle/enums'

type DamagePerTargetResult = SkillEffectPerTargetResult<{ damage: number }>
type HealPerTargetResult = SkillEffectPerTargetResult<{ heal: number }>
type ApplyStatusPerTargetResult = SkillEffectPerTargetResult<{
  statusEffectId: StatusEffectId
  statusName: string
  refreshed: boolean
  stacked: boolean
  stackCount: number
}>
type RemoveStatusPerTargetResult = SkillEffectPerTargetResult<{ removedStatusEffectId: StatusEffectId; removedStatusName: string }>
type DispelStatusPerTargetResult = SkillEffectPerTargetResult<{ removedCount: number; removedStatusEffectIds: StatusEffectId[]; removedStatusNames: string[] }>
type InterruptPerTargetResult = SkillEffectPerTargetResult<{ interrupted: boolean }>
type MovePerTargetResult = SkillEffectPerTargetResult<{ distance: number }>
type MoveSelfPerTargetResult = SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; from: number; to: number }>
type MoveEnemyPerTargetResult = SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; from: number; to: number }>
type AdjustActionGaugePerTargetResult = SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; beforeGauge: number; afterGauge: number; beforeChargeState: ChargeState; afterChargeState: ChargeState }>
type AdjustMoveGaugePerTargetResult = SkillEffectPerTargetResult<{ requestedDelta: number; appliedDelta: number; beforeGauge: number; afterGauge: number }>
type LearnSkillPerTargetResult = SkillEffectPerTargetResult<{ skillId: SkillId; skillName: string }>
type ForgetSkillPerTargetResult = SkillEffectPerTargetResult<{ skillId: SkillId; skillName: string; interrupted: boolean }>
type CustomPerTargetResult = SkillEffectPerTargetResult<Record<string, unknown>>

export function createEffectResultError(code: string, detail: string): SkillEffectResultError {
  return { code, detail }
}

export function createSummary<TData extends object>(perTarget: SkillEffectPerTargetResult<TData>[]): SkillEffectResultSummary {
  const successCount = perTarget.filter((item) => item.success).length
  const failCount = perTarget.length - successCount
  const totalAmount = perTarget.reduce((total, item) => {
    if (!item.success || typeof item.amount !== 'number' || !Number.isFinite(item.amount)) {
      return total
    }

    return total + item.amount
  }, 0)

  return {
    allSuccess: perTarget.length > 0 && failCount === 0,
    anySuccess: successCount > 0,
    successCount,
    failCount,
    totalAmount,
  }
}

export function createDamageResolvedResult(
  effectId: string,
  perTarget: DamagePerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): DamageEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'damage',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createHealResolvedResult(
  effectId: string,
  perTarget: HealPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): HealEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'heal',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createApplyStatusResolvedResult(
  effectId: string,
  perTarget: ApplyStatusPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): ApplyStatusEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'applyStatus',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createRemoveStatusResolvedResult(
  effectId: string,
  perTarget: RemoveStatusPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): RemoveStatusEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'removeStatus',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createDispelStatusResolvedResult(
  effectId: string,
  perTarget: DispelStatusPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): DispelStatusEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'dispelStatus',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createInterruptResolvedResult(
  effectId: string,
  perTarget: InterruptPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): InterruptEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'interrupt',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createMoveResolvedResult(
  effectId: string,
  perTarget: MovePerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): MoveEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'move',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createMoveSelfResolvedResult(
  effectId: string,
  perTarget: MoveSelfPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): MoveSelfEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'moveSelf',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createMoveEnemyResolvedResult(
  effectId: string,
  perTarget: MoveEnemyPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): MoveEnemyEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'moveEnemy',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createAdjustActionGaugeResolvedResult(
  effectId: string,
  perTarget: AdjustActionGaugePerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): AdjustActionGaugeEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'adjustActionGauge',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createAdjustMoveGaugeResolvedResult(
  effectId: string,
  perTarget: AdjustMoveGaugePerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): AdjustMoveGaugeEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'adjustMoveGauge',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createLearnSkillResolvedResult(
  effectId: string,
  perTarget: LearnSkillPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): LearnSkillEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'learnSkill',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createForgetSkillResolvedResult(
  effectId: string,
  perTarget: ForgetSkillPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
): ForgetSkillEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'forgetSkill',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
    },
    error,
  }
}

export function createCustomResolvedResult(
  effectId: string,
  perTarget: CustomPerTargetResult[],
  success = true,
  error?: SkillEffectResultError,
  extraData: Record<string, unknown> = {},
): CustomEffectResolvedResult {
  return {
    stage: 'resolved',
    effectId,
    type: 'custom',
    success,
    data: {
      perTarget,
      summary: createSummary(perTarget),
      ...extraData,
    },
    error,
  }
}

export function createEffectFailureResult(effect: SkillEffect, error: SkillEffectResultError): SkillEffectResolvedResult {
  switch (effect.type) {
    case 'damage':
      return createDamageResolvedResult(effect.id, [], false, error)
    case 'heal':
      return createHealResolvedResult(effect.id, [], false, error)
    case 'applyStatus':
      return createApplyStatusResolvedResult(effect.id, [], false, error)
    case 'removeStatus':
      return createRemoveStatusResolvedResult(effect.id, [], false, error)
    case 'dispelStatus':
      return createDispelStatusResolvedResult(effect.id, [], false, error)
    case 'interrupt':
      return createInterruptResolvedResult(effect.id, [], false, error)
    case 'move':
      return createMoveResolvedResult(effect.id, [], false, error)
    case 'moveSelf':
      return createMoveSelfResolvedResult(effect.id, [], false, error)
    case 'moveEnemy':
      return createMoveEnemyResolvedResult(effect.id, [], false, error)
    case 'adjustActionGauge':
      return createAdjustActionGaugeResolvedResult(effect.id, [], false, error)
    case 'adjustMoveGauge':
      return createAdjustMoveGaugeResolvedResult(effect.id, [], false, error)
    case 'learnSkill':
      return createLearnSkillResolvedResult(effect.id, [], false, error)
    case 'forgetSkill':
      return createForgetSkillResolvedResult(effect.id, [], false, error)
    case 'custom':
      return createCustomResolvedResult(effect.id, [], false, error)
    default: {
      const exhaustiveCheck: never = effect.type
      throw new Error(`未处理的技能效果类型: ${exhaustiveCheck}`)
    }
  }
}

export function buildCastAggregateSummary(results: SkillEffectResult[]): SkillCastAggregateSummary {
  const resolvedResults = results.filter((result): result is SkillEffectResolvedResult => result.stage === 'resolved')

  if (resolvedResults.length === 0) {
    return {
      allSuccess: false,
      anySuccess: false,
      successCount: 0,
      failCount: 0,
      totalAmount: 0,
    }
  }

  let successCount = 0
  let failCount = 0
  let totalAmount = 0
  let anySuccess = false
  let allSuccess = true

  for (const result of resolvedResults) {
    const summary = result.data.summary
    successCount += summary.successCount
    failCount += summary.failCount
    totalAmount += summary.totalAmount
    anySuccess = anySuccess || summary.anySuccess
    allSuccess = allSuccess && result.success
  }

  return {
    allSuccess,
    anySuccess,
    successCount,
    failCount,
    totalAmount,
  }
}
