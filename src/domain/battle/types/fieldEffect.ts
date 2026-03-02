import type { FieldEffectId, StatusEffectId } from './base'

export type FieldEffectType = 'status' | 'custom'

export interface FieldEffectDefinitionBase {
  id: FieldEffectId
  name: string
  iconId?: string
  flavorDescription?: string
  detailDescription?: string
  demo?: boolean
}

export interface StatusFieldEffectDefinition extends FieldEffectDefinitionBase {
  type: 'status'
  statusEffectId: StatusEffectId
}

export interface CustomFieldEffectDefinition extends FieldEffectDefinitionBase {
  type: 'custom'
}

export type FieldEffectDefinition = StatusFieldEffectDefinition | CustomFieldEffectDefinition
