import type { StatusEffect } from '../../../domain/battle/types'
import { cloneStatusEffect, isFiniteNumber } from './statusShared'

export function sanitizeIncomingStatusEffect(statusEffect: StatusEffect, sourceCharacterId: number): StatusEffect | null {
  const clonedStatus = cloneStatusEffect(statusEffect)
  const duration = isFiniteNumber(clonedStatus.duration) ? Math.floor(clonedStatus.duration) : 0

  if (duration <= 0) {
    return null
  }

  clonedStatus.duration = duration
  clonedStatus.sourceCharacterId = sourceCharacterId
  clonedStatus.visible = clonedStatus.visible !== false
  clonedStatus.stacks = Math.max(1, Math.floor(clonedStatus.stacks ?? 1))
  clonedStatus.periodicTickCounter = Math.max(0, Math.floor(clonedStatus.periodicTickCounter ?? 0))
  clonedStatus.initialDuration = Math.max(1, Math.floor(clonedStatus.initialDuration ?? duration))

  if (!Array.isArray(clonedStatus.tags)) {
    clonedStatus.tags = []
  }

  if (!Array.isArray(clonedStatus.statModifiers)) {
    clonedStatus.statModifiers = []
  }

  if (!Array.isArray(clonedStatus.eventModifiers)) {
    clonedStatus.eventModifiers = []
  }

  if (!Array.isArray(clonedStatus.directEffectModifiers)) {
    clonedStatus.directEffectModifiers = []
  }

  return clonedStatus
}
