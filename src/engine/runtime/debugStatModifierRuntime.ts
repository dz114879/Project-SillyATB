import {
  POSITION_MAX,
  POSITION_MIN,
} from '@/domain/battle/constants'
import type {
  BattleLogMeta,
  Character,
  CharacterBaseStatKey,
  DebugModifyParticipantStatAppliedEntry,
  DebugModifyParticipantStatUpdate,
  DebugModifyParticipantStatsPayload,
  DebugModifyParticipantStatsResult,
  DebugParticipantStatField,
  FieldState,
} from '@/domain/battle/types'
import type { BattleSettingValue } from '@/domain/settings/types'

import { DEBUG_STAT_MODIFIER_LOG_META } from '../logMeta'
import { resolveNonOverlapPosition } from '../systems/positionSystem'
import {
  recomputeParticipantComputedStats,
} from '../systems/statusSystem'
import { normalizeTargetRange } from '../systems/targetRangeUtils'

interface CreateDebugStatModifierRuntimeOptions {
  getParticipants: () => Character[]
  getParticipantById: (participantId: number) => Character | null
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  getFieldState?: () => FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
}

interface NormalizedUpdate {
  field: DebugParticipantStatField
  value: number
}

const BASE_STATS_PREFIX = 'baseStats.'
const BASE_STAT_FIELDS: CharacterBaseStatKey[] = [
  'maxHP',
  'maxMP',
  'SPD',
  'ATK',
  'DEF',
  'AGI',
  'HIT',
  'reach',
  'moveSpeed',
  'defenseEfficiency',
]

function isDebugParticipantStatField(value: string): value is DebugParticipantStatField {
  if (value === 'position' || value === 'size' || value === 'targetRange') {
    return true
  }

  if (!value.startsWith(BASE_STATS_PREFIX)) {
    return false
  }

  const statKey = value.slice(BASE_STATS_PREFIX.length)
  return BASE_STAT_FIELDS.includes(statKey as CharacterBaseStatKey)
}

function sanitizePosition(rawValue: number): number | null {
  if (!Number.isFinite(rawValue)) {
    return null
  }

  return Math.min(POSITION_MAX, Math.max(POSITION_MIN, Math.floor(rawValue)))
}

function sanitizeSize(rawValue: number): number | null {
  if (!Number.isFinite(rawValue)) {
    return null
  }

  return Math.min(500, Math.max(1, Math.floor(rawValue)))
}

function sanitizeBaseStatValue(statKey: CharacterBaseStatKey, rawValue: number): number | null {
  if (!Number.isFinite(rawValue)) {
    return null
  }

  if (statKey === 'maxMP' || statKey === 'defenseEfficiency') {
    return Math.max(0, rawValue)
  }

  return Math.max(1, rawValue)
}

function normalizeUpdate(update: DebugModifyParticipantStatUpdate): NormalizedUpdate | null {
  if (!isDebugParticipantStatField(update.field)) {
    return null
  }

  if (update.field === 'position') {
    const value = sanitizePosition(update.value)
    return value === null ? null : { field: update.field, value }
  }

  if (update.field === 'size') {
    const value = sanitizeSize(update.value)
    return value === null ? null : { field: update.field, value }
  }

  if (update.field === 'targetRange') {
    const value = normalizeTargetRange(update.value)
    return value === null ? null : { field: update.field, value }
  }

  const statKey = update.field.slice(BASE_STATS_PREFIX.length) as CharacterBaseStatKey
  const value = sanitizeBaseStatValue(statKey, update.value)

  return value === null
    ? null
    : {
        field: update.field,
        value,
      }
}

function resolveEditedParticipantOverlap(
  participant: Character,
  participants: Character[],
  previousPosition: number,
): { triggered: boolean; requestedPosition: number; resolvedPosition: number } {
  const requestedPosition = participant.position
  let resolvedPosition = requestedPosition

  for (const otherParticipant of participants) {
    if (otherParticipant.id === participant.id) {
      continue
    }

    const minDistance = Math.max(0, participant.size + otherParticipant.size)
    const nextPosition = resolveNonOverlapPosition({
      previousPosition,
      candidatePosition: resolvedPosition,
      opponentPosition: otherParticipant.position,
      minDistance,
    })

    resolvedPosition = Math.min(POSITION_MAX, Math.max(POSITION_MIN, Math.floor(nextPosition)))
  }

  participant.position = resolvedPosition

  return {
    triggered: resolvedPosition !== requestedPosition,
    requestedPosition,
    resolvedPosition,
  }
}

function formatAppliedEntries(entries: DebugModifyParticipantStatAppliedEntry[]): string {
  if (entries.length === 0) {
    return '无字段变化'
  }

  return entries
    .map((entry) => `${entry.field}:${entry.previousValue}->${entry.nextValue}`)
    .join(', ')
}

export interface DebugStatModifierRuntime {
  modifyParticipantStats: (payload: DebugModifyParticipantStatsPayload) => DebugModifyParticipantStatsResult
}

export function createDebugStatModifierRuntime(options: CreateDebugStatModifierRuntimeOptions): DebugStatModifierRuntime {
  const appendModifierLog = (message: string): void => {
    options.appendSystemLog(message, DEBUG_STAT_MODIFIER_LOG_META)
  }

  const modifyParticipantStats = (payload: DebugModifyParticipantStatsPayload): DebugModifyParticipantStatsResult => {
    const participant = options.getParticipantById(payload.participantId)

    if (!participant) {
      appendModifierLog(`数值修改失败：未找到角色 ${payload.participantId}。`)
      return {
        success: false,
        participantId: payload.participantId,
        reason: 'invalid_participant',
        applied: [],
      }
    }

    if (!Array.isArray(payload.updates) || payload.updates.length === 0) {
      appendModifierLog(`数值修改失败：${participant.name} 未提供任何可执行更新。`)
      return {
        success: false,
        participantId: payload.participantId,
        participantName: participant.name,
        participantRole: participant.role,
        reason: 'empty_updates',
        applied: [],
      }
    }

    const normalizedUpdateMap = new Map<DebugParticipantStatField, number>()

    for (const update of payload.updates) {
      const normalizedUpdate = normalizeUpdate(update)

      if (!normalizedUpdate) {
        appendModifierLog(`数值修改失败：${participant.name} 提交了非法字段或值（${update.field}=${update.value}）。`)
        return {
          success: false,
          participantId: payload.participantId,
          participantName: participant.name,
          participantRole: participant.role,
          reason: isDebugParticipantStatField(update.field) ? 'invalid_value' : 'invalid_field',
          applied: [],
        }
      }

      normalizedUpdateMap.set(normalizedUpdate.field, normalizedUpdate.value)
    }

    const applied: DebugModifyParticipantStatAppliedEntry[] = []
    let hasBaseStatsChange = false
    let hasPositionOrSizeChange = false
    const previousPosition = participant.position

    for (const [field, nextValue] of normalizedUpdateMap) {
      if (field === 'position') {
        if (participant.position !== nextValue) {
          applied.push({
            field,
            previousValue: participant.position,
            nextValue,
          })
          participant.position = nextValue
          hasPositionOrSizeChange = true
        }
        continue
      }

      if (field === 'size') {
        if (participant.size !== nextValue) {
          applied.push({
            field,
            previousValue: participant.size,
            nextValue,
          })
          participant.size = nextValue
          hasPositionOrSizeChange = true
        }
        continue
      }

      if (field === 'targetRange') {
        if (participant.targetRange !== nextValue) {
          applied.push({
            field,
            previousValue: participant.targetRange,
            nextValue,
          })
          participant.targetRange = nextValue
        }
        continue
      }

      const baseStatKey = field.slice(BASE_STATS_PREFIX.length) as CharacterBaseStatKey
      const previousValue = participant.baseStats[baseStatKey]

      if (previousValue === nextValue) {
        continue
      }

      participant.baseStats[baseStatKey] = nextValue
      hasBaseStatsChange = true
      applied.push({
        field,
        previousValue,
        nextValue,
      })
    }

    if (hasBaseStatsChange) {
      recomputeParticipantComputedStats(
        participant,
        options.getFieldState?.() ?? null,
        options.getSettingValue,
      )
    }

    const overlapResolution = hasPositionOrSizeChange
      ? resolveEditedParticipantOverlap(participant, options.getParticipants(), previousPosition)
      : undefined

    if (overlapResolution?.triggered) {
      const positionEntry = applied.find((entry) => entry.field === 'position')

      if (positionEntry) {
        positionEntry.nextValue = overlapResolution.resolvedPosition
      } else {
        applied.push({
          field: 'position',
          previousValue: overlapResolution.requestedPosition,
          nextValue: overlapResolution.resolvedPosition,
        })
      }
    }

    appendModifierLog(
      `数值修改成功：${participant.name}(${participant.role}) ${formatAppliedEntries(applied)}${
        overlapResolution?.triggered
          ? `；触发防重叠修正 position ${overlapResolution.requestedPosition}->${overlapResolution.resolvedPosition}`
          : ''
      }。`,
    )

    return {
      success: true,
      participantId: payload.participantId,
      participantName: participant.name,
      participantRole: participant.role,
      applied,
      overlapResolution,
    }
  }

  return {
    modifyParticipantStats,
  }
}
