import type {
  Character,
  SkillEffect,
  SkillId,
} from '../../../../domain/battle/types'
import { readNumberPayload } from '../payloadResolver'

export function resolveNearestOpponent(participants: Character[], self: Character): Character | null {
  const candidates = participants
    .filter((participant) => participant.id !== self.id && !participant.isDefeated)
    .sort((left, right) => {
      const leftRolePriority = left.role === self.role ? 1 : 0
      const rightRolePriority = right.role === self.role ? 1 : 0

      if (leftRolePriority !== rightRolePriority) {
        return leftRolePriority - rightRolePriority
      }

      const leftDistance = Math.abs(left.position - self.position)
      const rightDistance = Math.abs(right.position - self.position)

      if (leftDistance !== rightDistance) {
        return leftDistance - rightDistance
      }

      return left.id - right.id
    })

  return candidates[0] ?? null
}

function resolveIntegerDelta(payload: Record<string, unknown>, key: string, fallback: number): number {
  return Math.trunc(readNumberPayload(payload, key, fallback))
}

export function resolveMoveDistanceDelta(effect: SkillEffect, runtimePayload: Record<string, unknown>): number {
  const fallback = effect.distanceDelta ?? effect.moveAction?.distance ?? 0
  return resolveIntegerDelta(runtimePayload, 'distanceDelta', fallback)
}

export function resolveGaugeDelta(effect: SkillEffect, runtimePayload: Record<string, unknown>): number {
  const fallback = effect.delta ?? effect.power ?? 0
  return resolveIntegerDelta(runtimePayload, 'delta', fallback)
}

export function resolveEffectSkillId(effect: SkillEffect, runtimePayload: Record<string, unknown>): SkillId | null {
  const payloadSkillId = typeof runtimePayload.skillId === 'string' && runtimePayload.skillId.trim().length > 0
    ? runtimePayload.skillId.trim()
    : null
  const effectSkillId = typeof effect.skillId === 'string' && effect.skillId.trim().length > 0
    ? effect.skillId.trim()
    : null

  return payloadSkillId ?? effectSkillId
}

export function resolveEffectTags(effect: SkillEffect, runtimePayload: Record<string, unknown>, skillTags: string[]): string[] {
  const payloadTags = Array.isArray(runtimePayload.tags)
    ? runtimePayload.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
    : []

  if (payloadTags.length > 0) {
    return payloadTags
  }

  const effectTags = Array.isArray(effect.tags)
    ? effect.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
    : []

  if (effectTags.length > 0) {
    return effectTags
  }

  return skillTags.filter((tag) => typeof tag === 'string' && tag.trim().length > 0)
}

export function resolveScalingFormula(effect: SkillEffect, runtimePayload: Record<string, unknown>): string | undefined {
  return typeof runtimePayload.scalingFormula === 'string' ? runtimePayload.scalingFormula : effect.scalingFormula
}
