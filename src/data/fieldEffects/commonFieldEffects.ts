import type { FieldEffectDefinition, FieldEffectId } from '@/domain/battle/types'

function cloneFieldEffectDefinition(definition: FieldEffectDefinition): FieldEffectDefinition {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(definition)
  }

  return JSON.parse(JSON.stringify(definition)) as FieldEffectDefinition
}

// 预留：core registry 当前不再内置场地效果。
// 真实内容应通过 built-in mod（如 mod.fieldEffect）或 customData/mod data 注入。
const COMMON_FIELD_EFFECT_LIBRARY: Record<FieldEffectId, FieldEffectDefinition> = {}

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
