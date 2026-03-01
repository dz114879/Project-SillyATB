import type { Character, StatusEffect, StatusEffectId } from '../../../domain/battle/types'
import { checkStatusImmunity } from './statusImmunity'
import { sanitizeIncomingStatusEffect } from './statusSanitizer'
import type {
  ApplyStatusEffectContext,
  ApplyStatusEffectResult,
  ConsumeActionStatusEffectsContext,
  ConsumeEnemyActionStatusEffectsContext,
  ApplyStatusEffectExactContext,
  ApplyStatusEffectExactResult,
  ConsumeStatusEffectStackResult,
  RemoveStatusEffectsByPredicateContext,
  StatusDecayEntry,
  StatusDecayReason,
  TickStatusEffectsContext,
} from './statusTypes'
import { cloneStatusEffect, getStatusEffectStackCount, toPositiveInteger } from './statusShared'
import { collectEffectSourcesForParticipantWithField } from '../effects/effectSources'

function resolveStatusMaxStacks(statusEffect: StatusEffect): number {
  return toPositiveInteger(statusEffect.stacking?.maxStacks, 1)
}

function decayStatusEffects(
  participant: Character,
  durationType: StatusEffect['durationType'],
  reason: StatusDecayReason,
  includeStatusIds?: Set<StatusEffectId>,
): StatusDecayEntry[] {
  const expiredEffects: StatusDecayEntry[] = []

  for (let index = participant.statusEffects.length - 1; index >= 0; index -= 1) {
    const statusEffect = participant.statusEffects[index]

    if (statusEffect.durationType !== durationType) {
      continue
    }

    if (includeStatusIds && !includeStatusIds.has(statusEffect.id)) {
      continue
    }

    statusEffect.duration -= 1

    if (statusEffect.duration > 0) {
      continue
    }

    participant.statusEffects.splice(index, 1)
    expiredEffects.push({
      participant,
      statusEffect: cloneStatusEffect(statusEffect),
      reason,
    })
  }

  return expiredEffects
}

export function tickStatusEffects(context: TickStatusEffectsContext): StatusDecayEntry[] {
  const expiredEffects: StatusDecayEntry[] = []

  for (const participant of context.participants) {
    const participantExpiredEffects = decayStatusEffects(participant, 'tick', 'tick')

    if (participantExpiredEffects.length > 0) {
      expiredEffects.push(...participantExpiredEffects)
    }
  }

  return expiredEffects
}

export function consumeActionStatusEffects(context: ConsumeActionStatusEffectsContext): StatusDecayEntry[] {
  return decayStatusEffects(context.participant, 'action', 'action', context.includeStatusIds)
}

export function consumeEnemyActionStatusEffects(context: ConsumeEnemyActionStatusEffectsContext): StatusDecayEntry[] {
  const expiredEffects: StatusDecayEntry[] = []

  for (const participant of context.participants) {
    if (participant.role === context.actor.role || participant.isDefeated) {
      continue
    }

    const participantExpiredEffects = decayStatusEffects(participant, 'enemyAction', 'enemyAction')

    if (participantExpiredEffects.length > 0) {
      expiredEffects.push(...participantExpiredEffects)
    }
  }

  return expiredEffects
}

export function applyStatusEffect(context: ApplyStatusEffectContext): ApplyStatusEffectResult {
  const incoming = sanitizeIncomingStatusEffect(context.statusEffect, context.sourceCharacterId)

  if (!incoming) {
    return {
      applied: false,
      refreshed: false,
      stacked: false,
      statusEffect: null,
    }
  }

  if (context.respectImmunity !== false) {
    const effectSources = collectEffectSourcesForParticipantWithField({
      participant: context.target,
      fieldState: context.fieldState,
      getSettingValue: context.getSettingValue,
    })
    const immunityResult = checkStatusImmunity(context.target, incoming, {
      effectSources,
    })

    if (immunityResult.immune) {
      return {
        applied: false,
        refreshed: false,
        stacked: false,
        statusEffect: null,
        immune: true,
        immunitySourceStatus: immunityResult.sourceStatusEffect ?? null,
        immunityReason: immunityResult.reason,
      }
    }
  }

  const existingIndex = context.target.statusEffects.findIndex((statusEffect) => statusEffect.id === incoming.id)

  if (existingIndex >= 0) {
    const existingStatusEffect = context.target.statusEffects[existingIndex]
    const maxStacks = Math.max(resolveStatusMaxStacks(existingStatusEffect), resolveStatusMaxStacks(incoming))
    const currentStacks = Math.max(1, getStatusEffectStackCount(existingStatusEffect))
    const nextStacks = currentStacks < maxStacks ? currentStacks + 1 : currentStacks
    const nextDuration = Math.max(existingStatusEffect.duration, incoming.duration)
    const preservedCounter = Math.max(0, Math.floor(existingStatusEffect.periodicTickCounter ?? 0))

    const mergedStatusEffect: StatusEffect = {
      ...incoming,
      duration: nextDuration,
      stacks: nextStacks,
      periodicTickCounter: preservedCounter,
      initialDuration: Math.max(
        Math.floor(existingStatusEffect.initialDuration ?? existingStatusEffect.duration),
        Math.floor(incoming.initialDuration ?? incoming.duration),
        nextDuration,
      ),
    }

    context.target.statusEffects[existingIndex] = mergedStatusEffect

    return {
      applied: true,
      refreshed: true,
      stacked: nextStacks > currentStacks,
      statusEffect: cloneStatusEffect(mergedStatusEffect),
    }
  }

  const nextStatusEffect: StatusEffect = {
    ...incoming,
    stacks: 1,
    periodicTickCounter: Math.max(0, Math.floor(incoming.periodicTickCounter ?? 0)),
    initialDuration: Math.max(1, Math.floor(incoming.initialDuration ?? incoming.duration)),
  }

  context.target.statusEffects.push(nextStatusEffect)

  return {
    applied: true,
    refreshed: false,
    stacked: false,
    statusEffect: cloneStatusEffect(nextStatusEffect),
  }
}

function clampDebugDuration(duration: number): number {
  const normalized = Math.floor(duration)
  return Math.min(9999, Math.max(1, normalized))
}

export function applyStatusEffectExact(context: ApplyStatusEffectExactContext): ApplyStatusEffectExactResult {
  const incoming = sanitizeIncomingStatusEffect(context.statusEffect, context.sourceCharacterId)

  if (!incoming) {
    return {
      applied: false,
      refreshed: false,
      stacked: false,
      statusEffect: null,
      reason: 'invalid_status',
    }
  }

  if (!Number.isFinite(context.duration)) {
    return {
      applied: false,
      refreshed: false,
      stacked: false,
      statusEffect: null,
      reason: 'invalid_duration',
    }
  }

  if (context.respectImmunity !== false) {
    const effectSources = collectEffectSourcesForParticipantWithField({
      participant: context.target,
      fieldState: context.fieldState,
      getSettingValue: context.getSettingValue,
    })
    const immunityResult = checkStatusImmunity(context.target, incoming, {
      effectSources,
    })

    if (immunityResult.immune) {
      return {
        applied: false,
        refreshed: false,
        stacked: false,
        statusEffect: null,
        immune: true,
        immunitySourceStatus: immunityResult.sourceStatusEffect ?? null,
        immunityReason: immunityResult.reason,
      }
    }
  }

  const maxStacks = resolveStatusMaxStacks(incoming)
  const supportsStacking = maxStacks > 1
  const requestedStacks =
    typeof context.stacks === 'number' && Number.isFinite(context.stacks)
      ? Math.floor(context.stacks)
      : 1
  const nextStacks = supportsStacking
    ? Math.min(maxStacks, Math.max(1, requestedStacks))
    : 1
  const nextDuration = clampDebugDuration(context.duration)

  const nextStatusEffect: StatusEffect = {
    ...incoming,
    duration: nextDuration,
    stacks: nextStacks,
    periodicTickCounter: 0,
    initialDuration: nextDuration,
  }

  const existingIndex = context.target.statusEffects.findIndex((statusEffect) => statusEffect.id === incoming.id)

  if (existingIndex >= 0) {
    context.target.statusEffects[existingIndex] = nextStatusEffect

    return {
      applied: true,
      refreshed: true,
      stacked: false,
      statusEffect: cloneStatusEffect(nextStatusEffect),
      finalDuration: nextDuration,
      finalStacks: nextStacks,
      maxStacks,
    }
  }

  context.target.statusEffects.push(nextStatusEffect)

  return {
    applied: true,
    refreshed: false,
    stacked: false,
    statusEffect: cloneStatusEffect(nextStatusEffect),
    finalDuration: nextDuration,
    finalStacks: nextStacks,
    maxStacks,
  }
}

export function consumeStatusEffectStack(
  participant: Character,
  statusEffectId: StatusEffectId,
  amount = 1,
): ConsumeStatusEffectStackResult {
  const statusIndex = participant.statusEffects.findIndex((statusEffect) => statusEffect.id === statusEffectId)

  if (statusIndex < 0) {
    return {
      consumed: false,
      removed: false,
      statusEffect: null,
      nextStacks: 0,
    }
  }

  const consumedAmount = Math.max(1, Math.floor(amount))
  const statusEffect = participant.statusEffects[statusIndex]
  const currentStacks = Math.max(1, getStatusEffectStackCount(statusEffect))
  const nextStacks = Math.max(0, currentStacks - consumedAmount)

  if (nextStacks > 0) {
    statusEffect.stacks = nextStacks

    return {
      consumed: true,
      removed: false,
      statusEffect: cloneStatusEffect(statusEffect),
      nextStacks,
    }
  }

  const [removedStatus] = participant.statusEffects.splice(statusIndex, 1)

  return {
    consumed: true,
    removed: true,
    statusEffect: removedStatus ? cloneStatusEffect(removedStatus) : null,
    nextStacks: 0,
  }
}

export function removeStatusEffectsByPredicate(context: RemoveStatusEffectsByPredicateContext): StatusEffect[] {
  const removedStatusEffects: StatusEffect[] = []
  const maxCount =
    typeof context.maxCount === 'number' && Number.isFinite(context.maxCount)
      ? Math.max(0, Math.floor(context.maxCount))
      : Number.POSITIVE_INFINITY

  if (maxCount <= 0) {
    return removedStatusEffects
  }

  for (let index = context.participant.statusEffects.length - 1; index >= 0; index -= 1) {
    if (removedStatusEffects.length >= maxCount) {
      break
    }

    const statusEffect = context.participant.statusEffects[index]

    if (!context.predicate(statusEffect)) {
      continue
    }

    context.participant.statusEffects.splice(index, 1)
    removedStatusEffects.push(cloneStatusEffect(statusEffect))
  }

  removedStatusEffects.reverse()

  return removedStatusEffects
}

export function removeStatusEffectById(participant: Character, statusEffectId: StatusEffectId): StatusEffect | null {
  const removedStatuses = removeStatusEffectsByPredicate({
    participant,
    predicate: (statusEffect) => statusEffect.id === statusEffectId,
    maxCount: 1,
  })

  return removedStatuses[0] ?? null
}
