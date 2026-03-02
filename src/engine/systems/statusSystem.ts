export type {
  ApplyStatusEffectContext,
  ApplyStatusEffectResult,
  ApplyStatusOnExpireTriggerContext,
  ApplyStatusEffectExactContext,
  ApplyStatusOnExpireTriggerResult,
  ApplyStatusEffectExactResult,
  ConsumeActionStatusEffectsContext,
  ConsumeEnemyActionStatusEffectsContext,
  ConsumeStatusEffectStackResult,
  ExecutePeriodicStatusEffectsContext,
  RemoveStatusEffectsByPredicateContext,
  StatusControlFailure,
  StatusControlFailureCode,
  StatusDecayEntry,
  StatusDecayReason,
  StatusImmunityCheckResult,
  StatusOnExpireDefeatEventContext,
  StatusPeriodicExecutionEntry,
  TickStatusEffectsContext,
} from './status/statusTypes'

export { getStatusEffectStackCount } from './status/statusShared'

export {
  applyModifierOperation,
  recomputeParticipantComputedStats,
  recomputeParticipantsComputedStats,
} from './status/statusStatModifiers'

export {
  computeStatusPeriodicCurveMultiplier,
  executePeriodicStatusEffects,
} from './status/statusPeriodic'

export { checkStatusImmunity } from './status/statusImmunity'

export {
  findFailNextMoveControl,
  resolveStatusControlFailure,
} from './status/statusControl'

export {
  applyStatusOnExpireTrigger,
  resolveStatusOnExpireTrigger,
} from './status/statusTriggers'

export {
  applyStatusEffect,
  consumeActionStatusEffects,
  consumeEnemyActionStatusEffects,
  applyStatusEffectExact,
  consumeStatusEffectStack,
  removeStatusEffectById,
  removeStatusEffectsByPredicate,
  tickStatusEffects,
} from './status/statusStacking'
