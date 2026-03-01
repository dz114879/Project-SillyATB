import type {
  Character,
  CharacterId,
  EventModifierDescriptor,
  FieldEffectDefinition,
  FieldState,
  SkillId,
  StatModifierDescriptor,
  StatusControlConfig,
  StatusDirectEffectModifierDescriptor,
  StatusEffect,
  StatusImmunityConfig,
  StatusPeriodicConfig,
} from '../../../domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'
import { getFieldEffectById, getStatusEffectById } from '@/data/registry'
import { FIELD_EFFECT_SETTING_IDS } from '@/mods/builtInMods/fieldEffect/settings'
import { checkStatusImmunity } from '../status/statusImmunity'
import { getStatusEffectStackCount, isFiniteNumber } from '../status/statusShared'

export type EffectSourceType = 'status' | 'field'

export interface EffectPeriodicCounter {
  get: () => number
  set: (next: number) => void
}

export interface EffectSource {
  type: EffectSourceType
  sourceId: string
  sourceName: string
  sourceCharacterId: CharacterId
  sourceSkillId?: SkillId
  tags: string[]
  statModifiers: StatModifierDescriptor[]
  eventModifiers: EventModifierDescriptor[]
  directEffectModifiers: StatusDirectEffectModifierDescriptor[]
  periodic?: StatusPeriodicConfig
  control?: StatusControlConfig
  immunity?: StatusImmunityConfig
  stackCount: number
  initialDuration?: number
  remainingDuration?: number
  originStatusEffect?: StatusEffect
}

export interface EffectSourceInstance extends EffectSource {
  owner: Character
  periodicCounter?: EffectPeriodicCounter
}

function normalizeDurationValue(value: unknown): number | undefined {
  if (!isFiniteNumber(value)) {
    return undefined
  }

  return Math.floor(value)
}

export function buildStatusEffectSource(statusEffect: StatusEffect): EffectSource {
  return {
    type: 'status',
    sourceId: statusEffect.id,
    sourceName: statusEffect.name,
    sourceCharacterId: statusEffect.sourceCharacterId,
    tags: statusEffect.tags ?? [],
    statModifiers: statusEffect.statModifiers ?? [],
    eventModifiers: statusEffect.eventModifiers ?? [],
    directEffectModifiers: statusEffect.directEffectModifiers ?? [],
    periodic: statusEffect.periodic,
    control: statusEffect.control,
    immunity: statusEffect.immunity,
    stackCount: getStatusEffectStackCount(statusEffect),
    initialDuration: normalizeDurationValue(statusEffect.initialDuration ?? statusEffect.duration),
    remainingDuration: normalizeDurationValue(statusEffect.duration),
    originStatusEffect: statusEffect,
  }
}

export function buildFieldEffectSource(
  fieldState: FieldState,
  definition: FieldEffectDefinition,
  statusTemplate?: StatusEffect | null,
): EffectSource | null {
  if (definition.type !== 'status' || !statusTemplate) {
    return null
  }

  return {
    type: 'field',
    sourceId: definition.id,
    sourceName: definition.name,
    sourceCharacterId: fieldState.sourceCharacterId,
    sourceSkillId: fieldState.sourceSkillId,
    tags: statusTemplate.tags ?? [],
    statModifiers: statusTemplate.statModifiers ?? [],
    eventModifiers: statusTemplate.eventModifiers ?? [],
    directEffectModifiers: statusTemplate.directEffectModifiers ?? [],
    periodic: statusTemplate.periodic,
    control: statusTemplate.control,
    immunity: statusTemplate.immunity,
    stackCount: 1,
    initialDuration: normalizeDurationValue(fieldState.initialRemaining ?? fieldState.remaining),
    remainingDuration: normalizeDurationValue(fieldState.remaining),
  }
}

function createStatusPeriodicCounter(statusEffect: StatusEffect): EffectPeriodicCounter {
  return {
    get: () => Math.max(0, Math.floor(statusEffect.periodicTickCounter ?? 0)),
    set: (next) => {
      statusEffect.periodicTickCounter = next
    },
  }
}

function createFieldPeriodicCounter(fieldState: FieldState, participantId: CharacterId): EffectPeriodicCounter {
  return {
    get: () => Math.max(0, Math.floor(fieldState.periodicTickCounterByTargetId?.[participantId] ?? 0)),
    set: (next) => {
      if (!fieldState.periodicTickCounterByTargetId) {
        fieldState.periodicTickCounterByTargetId = {}
      }

      fieldState.periodicTickCounterByTargetId[participantId] = next
    },
  }
}

export interface CollectEffectSourcesForParticipantContext {
  participant: Character
  fieldState?: FieldState | null
  fieldEffectDefinition?: FieldEffectDefinition | null
  fieldEffectStatusTemplate?: StatusEffect | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

export interface CollectEffectSourcesForParticipantsContext {
  participants: Character[]
  fieldState?: FieldState | null
  fieldEffectDefinition?: FieldEffectDefinition | null
  fieldEffectStatusTemplate?: StatusEffect | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

function shouldRespectFieldEffectImmunity(
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined,
): boolean {
  return getSettingValue?.(FIELD_EFFECT_SETTING_IDS.respectStatusImmunity) === true
}

export function collectEffectSourcesForParticipant(
  context: CollectEffectSourcesForParticipantContext,
): EffectSourceInstance[] {
  const sources: EffectSourceInstance[] = []

  for (const statusEffect of context.participant.statusEffects) {
    const source = buildStatusEffectSource(statusEffect)
    const periodicCounter = statusEffect.periodic
      ? createStatusPeriodicCounter(statusEffect)
      : undefined

    sources.push({
      ...source,
      owner: context.participant,
      periodicCounter,
    })
  }

  if (context.fieldState && context.fieldEffectDefinition) {
    const fieldSource = buildFieldEffectSource(
      context.fieldState,
      context.fieldEffectDefinition,
      context.fieldEffectStatusTemplate,
    )

    if (fieldSource) {
      const respectImmunity = shouldRespectFieldEffectImmunity(context.getSettingValue)
      const blockedByImmunity = respectImmunity && context.fieldEffectStatusTemplate
        ? checkStatusImmunity(context.participant, context.fieldEffectStatusTemplate).immune
        : false

      if (blockedByImmunity) {
        return sources
      }

      const periodicCounter = fieldSource.periodic
        ? createFieldPeriodicCounter(context.fieldState, context.participant.id)
        : undefined

      sources.push({
        ...fieldSource,
        owner: context.participant,
        periodicCounter,
      })
    }
  }

  return sources
}

export function collectEffectSourcesForParticipants(
  context: CollectEffectSourcesForParticipantsContext,
): EffectSourceInstance[] {
  const sources: EffectSourceInstance[] = []

  for (const participant of context.participants) {
    sources.push(...collectEffectSourcesForParticipant({
      participant,
      fieldState: context.fieldState,
      fieldEffectDefinition: context.fieldEffectDefinition,
      fieldEffectStatusTemplate: context.fieldEffectStatusTemplate,
      getSettingValue: context.getSettingValue,
    }))
  }

  return sources
}


export interface ResolvedFieldEffectContext {
  fieldState: FieldState | null
  fieldEffectDefinition: FieldEffectDefinition | null
  fieldEffectStatusTemplate: StatusEffect | null
}

export function resolveFieldEffectContext(fieldState?: FieldState | null): ResolvedFieldEffectContext {
  if (!fieldState) {
    return {
      fieldState: null,
      fieldEffectDefinition: null,
      fieldEffectStatusTemplate: null,
    }
  }

  const fieldEffectId = fieldState.effectId ?? fieldState.id
  const definition = fieldEffectId ? getFieldEffectById(fieldEffectId) : null
  const statusTemplate = definition && definition.type === 'status'
    ? getStatusEffectById(definition.statusEffectId)
    : null

  return {
    fieldState,
    fieldEffectDefinition: definition,
    fieldEffectStatusTemplate: statusTemplate,
  }
}

export function collectEffectSourcesForParticipantWithField(context: {
  participant: Character
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}): EffectSourceInstance[] {
  const resolved = resolveFieldEffectContext(context.fieldState)

  return collectEffectSourcesForParticipant({
    participant: context.participant,
    fieldState: resolved.fieldState,
    fieldEffectDefinition: resolved.fieldEffectDefinition,
    fieldEffectStatusTemplate: resolved.fieldEffectStatusTemplate,
    getSettingValue: context.getSettingValue,
  })
}

export function collectEffectSourcesForParticipantsWithField(context: {
  participants: Character[]
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}): EffectSourceInstance[] {
  const resolved = resolveFieldEffectContext(context.fieldState)

  return collectEffectSourcesForParticipants({
    participants: context.participants,
    fieldState: resolved.fieldState,
    fieldEffectDefinition: resolved.fieldEffectDefinition,
    fieldEffectStatusTemplate: resolved.fieldEffectStatusTemplate,
    getSettingValue: context.getSettingValue,
  })
}
