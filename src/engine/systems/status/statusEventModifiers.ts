import type { HookTiming } from '../../../domain/battle/enums'
import type {
  BattleEvent,
  Character,
  EventModifierDescriptor,
  FieldState,
  StatusDirectEffectModifierDescriptor,
  TagMatchMode,
} from '../../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import { applyModifierOperation } from './statusStatModifiers'
import {
  collectEffectSourcesForParticipantWithField,
  collectEffectSourcesForParticipantsWithField,
} from '../effects/effectSources'

export interface CollectStatusEventModifiersContext {
  timing: HookTiming
  event: BattleEvent
  participants: Character[]
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface MatchedStatusEventModifier {
  owner: Character
  eventModifier: EventModifierDescriptor
}

export interface CollectDirectEffectMultiplierContext {
  participant: Character
  affect: 'damage' | 'heal'
  appliesTo: 'outgoing' | 'incoming'
  effectiveTags: string[]
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) {
    return []
  }

  return tags
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
}

function readPayloadEffectiveTags(payload: BattleEvent['payload']): string[] {
  return normalizeTags(payload?.effectiveTags)
}

export function resolveEventEffectiveTags(event: BattleEvent, participants: Character[]): string[] {
  const payloadTags = readPayloadEffectiveTags(event.payload)

  if (payloadTags.length > 0) {
    return payloadTags
  }

  if (!event.skillId) {
    return []
  }

  const actor = participants.find((participant) => participant.id === event.actorId)

  if (!actor) {
    return []
  }

  const skill = actor.skillList.find((item) => item.id === event.skillId)

  if (!skill) {
    return []
  }

  return normalizeTags(skill.tags)
}

function matchStatusEventModifier(
  event: BattleEvent,
  timing: HookTiming,
  eventModifier: EventModifierDescriptor,
  effectiveTags: string[],
): boolean {
  const eventModifierTiming = eventModifier.timing ?? 'before'

  if (eventModifierTiming !== timing) {
    return false
  }

  if (!eventModifier.eventTypes || eventModifier.eventTypes.length === 0) {
    return false
  }

  if (!eventModifier.eventTypes.includes(event.type)) {
    return false
  }

  if (!eventModifier.tags || eventModifier.tags.length === 0) {
    return true
  }

  return eventModifier.tags.some((tag) => effectiveTags.includes(tag))
}

export function collectMatchedStatusEventModifiers(
  context: CollectStatusEventModifiersContext,
): MatchedStatusEventModifier[] {
  const matched: MatchedStatusEventModifier[] = []
  const relatedParticipantIds = new Set<number>([context.event.actorId, ...context.event.targetIds])
  const effectiveTags = resolveEventEffectiveTags(context.event, context.participants)
  const sources = collectEffectSourcesForParticipantsWithField({
    participants: context.participants,
    fieldState: context.fieldState,
    getSettingValue: context.getSettingValue,
  })

  for (const source of sources) {
    if (!relatedParticipantIds.has(source.owner.id)) {
      continue
    }

    if (source.stackCount <= 0) {
      continue
    }

    for (const eventModifier of source.eventModifiers) {
      if (!matchStatusEventModifier(context.event, context.timing, eventModifier, effectiveTags)) {
        continue
      }

      for (let stackIndex = 0; stackIndex < source.stackCount; stackIndex += 1) {
        matched.push({
          owner: source.owner,
          eventModifier,
        })
      }
    }
  }

  return matched
}

function readPayloadNumber(payload: Record<string, unknown>, key: string, fallback: number): number {
  const value = payload[key]

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  return value
}

function applyDefenseEventModifierToDamage(power: number, eventModifier: EventModifierDescriptor): number {
  if (eventModifier.op === 'add') {
    return power - eventModifier.value
  }

  if (eventModifier.op === 'mul') {
    if (eventModifier.value === 0) {
      return power
    }

    return power / eventModifier.value
  }

  return eventModifier.value
}

export function applyStatusEventModifierToEvent(
  event: BattleEvent,
  matchedEventModifier: MatchedStatusEventModifier,
): BattleEvent {
  const payload = { ...(event.payload ?? {}) }
  const ownerId = matchedEventModifier.owner.id
  const eventModifier = matchedEventModifier.eventModifier

  if (event.type === 'DamageApply') {
    if (ownerId === event.actorId && eventModifier.stat === 'ATK') {
      const currentPower = readPayloadNumber(payload, 'power', 0)
      payload.power = applyModifierOperation(currentPower, eventModifier.op, eventModifier.value)
    }

    if (event.targetIds.includes(ownerId) && eventModifier.stat === 'DEF') {
      const currentPower = readPayloadNumber(payload, 'power', 0)
      payload.power = applyDefenseEventModifierToDamage(currentPower, eventModifier)
    }

    const currentHitRateBonus = readPayloadNumber(payload, 'hitRateBonus', 0)

    if (ownerId === event.actorId && eventModifier.stat === 'HIT') {
      payload.hitRateBonus = applyModifierOperation(currentHitRateBonus, eventModifier.op, eventModifier.value)
    }
  }

  if (event.type === 'HealApply') {
    if (ownerId === event.actorId && eventModifier.stat === 'HP') {
      const currentPower = readPayloadNumber(payload, 'power', 0)
      payload.power = applyModifierOperation(currentPower, eventModifier.op, eventModifier.value)
    }
  }

  if (typeof payload.power === 'number' && Number.isFinite(payload.power)) {
    payload.power = Math.max(0, payload.power)
  }

  return {
    ...event,
    payload,
  }
}

function matchDirectEffectModifierTags(
  directModifier: StatusDirectEffectModifierDescriptor,
  effectiveTags: string[],
): boolean {
  const tags = normalizeTags(directModifier.tags)

  if (tags.length === 0) {
    return true
  }

  if (effectiveTags.length === 0) {
    return false
  }

  const matchMode: TagMatchMode = directModifier.matchMode ?? 'any'

  if (matchMode === 'all') {
    return tags.every((tag) => effectiveTags.includes(tag))
  }

  return tags.some((tag) => effectiveTags.includes(tag))
}

export function collectStatusDirectEffectMultiplier(
  context: CollectDirectEffectMultiplierContext,
): number {
  let totalMultiplier = 1
  const sources = collectEffectSourcesForParticipantWithField({
    participant: context.participant,
    fieldState: context.fieldState,
    getSettingValue: context.getSettingValue,
  })

  for (const source of sources) {
    if (source.stackCount <= 0) {
      continue
    }

    const directEffectModifiers = source.directEffectModifiers ?? []

    for (const directModifier of directEffectModifiers) {
      if (directModifier.affect !== context.affect || directModifier.appliesTo !== context.appliesTo) {
        continue
      }

      if (!matchDirectEffectModifierTags(directModifier, context.effectiveTags)) {
        continue
      }

      if (typeof directModifier.multiplier !== 'number' || !Number.isFinite(directModifier.multiplier)) {
        continue
      }

      const safeMultiplier = Math.max(0, directModifier.multiplier)

      for (let stackIndex = 0; stackIndex < source.stackCount; stackIndex += 1) {
        totalMultiplier *= safeMultiplier
      }
    }
  }

  return totalMultiplier
}
