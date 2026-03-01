import type { FieldEffectDefinition, FieldEffectId } from '@/domain/battle/types'

function cloneFieldEffectDefinition(definition: FieldEffectDefinition): FieldEffectDefinition {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(definition)
  }

  return JSON.parse(JSON.stringify(definition)) as FieldEffectDefinition
}

const EMERALD_DOMAIN: FieldEffectDefinition = {
  id: 'emerald_domain',
  name: '[场地演示]翡翠领域',
  iconId: 'emerald_domain',
  flavorDescription: '翠色涟漪覆盖战场，能量缓缓流动。',
  detailDescription: '场地演示效果：借用基础防御强化模板。',
  type: 'status',
  statusEffectId: 'guard_ice_buff',
  demo: true,
}

const CRIMSON_DOMAIN: FieldEffectDefinition = {
  id: 'crimson_domain',
  name: '[场地演示]赤红领域',
  iconId: 'crimson_domain',
  flavorDescription: '炽红火纹映出锋芒，进攻意志被激发。',
  detailDescription: '场地演示效果：借用基础攻击强化模板。',
  type: 'status',
  statusEffectId: 'battle_focus_buff',
  demo: true,
}

const COMMON_FIELD_EFFECT_LIBRARY: Record<FieldEffectId, FieldEffectDefinition> = {
  [EMERALD_DOMAIN.id]: EMERALD_DOMAIN,
  [CRIMSON_DOMAIN.id]: CRIMSON_DOMAIN,
}

export const COMMON_FIELD_EFFECT_IDS = Object.freeze(
  Object.keys(COMMON_FIELD_EFFECT_LIBRARY) as FieldEffectId[],
)

export function getCommonFieldEffectById(fieldEffectId: FieldEffectId): FieldEffectDefinition | null {
  const definition = COMMON_FIELD_EFFECT_LIBRARY[fieldEffectId]

  if (!definition) {
    return null
  }

  return cloneFieldEffectDefinition(definition)
}
