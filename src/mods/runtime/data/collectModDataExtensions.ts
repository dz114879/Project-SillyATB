import type { FieldEffectDefinition, Skill, StatusEffect } from '@/domain/battle/types'

import type { ModDataBlock, ModDataExtensions, ValidatedMod } from '../types'

export interface ModDataCollectionResult {
  data: {
    skills: Skill[]
    statusEffects: StatusEffect[]
    fieldEffects: FieldEffectDefinition[]
  }
  warnings: string[]
  errors: string[]
}

function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value)
  }

  return JSON.parse(JSON.stringify(value)) as T
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function normalizeModDataBlock<T>(
  block: unknown,
  label: keyof ModDataExtensions,
  modId: string,
  sourcePath: string,
  errors: string[],
): T[] | null {
  if (!isRecord(block)) {
    errors.push(`[mod-loader] mod "${modId}" 的 data.${label} 必须是对象。来源：${sourcePath}`)
    return null
  }

  if (block.mode !== 'append') {
    errors.push(`[mod-loader] mod "${modId}" 的 data.${label}.mode 必须为 "append"。来源：${sourcePath}`)
    return null
  }

  if (!Array.isArray(block.items)) {
    errors.push(`[mod-loader] mod "${modId}" 的 data.${label}.items 必须是数组。来源：${sourcePath}`)
    return null
  }

  return cloneValue(block.items as ModDataBlock<T>['items'])
}

export function collectModDataExtensions(sortedMods: ValidatedMod[]): ModDataCollectionResult {
  const data: ModDataCollectionResult['data'] = {
    skills: [],
    statusEffects: [],
    fieldEffects: [],
  }
  const warnings: string[] = []
  const errors: string[] = []

  for (const entry of sortedMods) {
    const dataBlock = entry.mod.data

    if (dataBlock === undefined) {
      continue
    }

    if (!isRecord(dataBlock)) {
      errors.push(`[mod-loader] mod "${entry.manifest.id}" 的 data 必须是对象。来源：${entry.sourcePath}`)
      continue
    }

    if (dataBlock.skills !== undefined) {
      const items = normalizeModDataBlock<Skill>(
        dataBlock.skills,
        'skills',
        entry.manifest.id,
        entry.sourcePath,
        errors,
      )

      if (items) {
        data.skills.push(...items)
      }
    }

    if (dataBlock.statusEffects !== undefined) {
      const items = normalizeModDataBlock<StatusEffect>(
        dataBlock.statusEffects,
        'statusEffects',
        entry.manifest.id,
        entry.sourcePath,
        errors,
      )

      if (items) {
        data.statusEffects.push(...items)
      }
    }

    if (dataBlock.fieldEffects !== undefined) {
      const items = normalizeModDataBlock<FieldEffectDefinition>(
        dataBlock.fieldEffects,
        'fieldEffects',
        entry.manifest.id,
        entry.sourcePath,
        errors,
      )

      if (items) {
        data.fieldEffects.push(...items)
      }
    }
  }

  return {
    data,
    warnings,
    errors,
  }
}
