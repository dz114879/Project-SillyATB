import type {
  DebugModifyParticipantStatUpdate,
  DebugModifyParticipantStatsFailureReason,
  DebugModifyParticipantStatsPayload,
} from '@/domain/battle/types'

export function normalizeApplyDuration(duration: number): number | null {
  if (!Number.isFinite(duration) || duration <= 0) {
    return null
  }

  return Math.min(9999, Math.max(1, Math.floor(duration)))
}

export function normalizeEditDuration(duration: number): number | null {
  if (!Number.isFinite(duration) || duration < 0) {
    return null
  }

  return Math.min(9999, Math.max(0, Math.floor(duration)))
}

export function normalizeApplyStacks(stacks: number | undefined): number | undefined | null {
  if (stacks === undefined) {
    return undefined
  }

  if (!Number.isFinite(stacks) || stacks <= 0) {
    return null
  }

  return Math.max(1, Math.floor(stacks))
}

export function normalizeEditStacks(stacks: number | undefined): number | undefined | null {
  if (stacks === undefined) {
    return undefined
  }

  if (!Number.isFinite(stacks) || stacks < 1) {
    return null
  }

  return Math.floor(stacks)
}

interface NormalizeDebugStatUpdatesSuccess {
  ok: true
  updates: DebugModifyParticipantStatUpdate[]
}

interface NormalizeDebugStatUpdatesFailure {
  ok: false
  reason: Extract<DebugModifyParticipantStatsFailureReason, 'empty_updates' | 'invalid_value'>
}

export type NormalizeDebugStatUpdatesResult = NormalizeDebugStatUpdatesSuccess | NormalizeDebugStatUpdatesFailure

export function normalizeDebugStatUpdates(
  updates: DebugModifyParticipantStatsPayload['updates'],
): NormalizeDebugStatUpdatesResult {
  if (!Array.isArray(updates) || updates.length === 0) {
    return {
      ok: false,
      reason: 'empty_updates',
    }
  }

  const normalizedUpdates = updates.map((update) => ({
    field: update.field,
    value: Number(update.value),
  }))

  if (normalizedUpdates.some((update) => !Number.isFinite(update.value))) {
    return {
      ok: false,
      reason: 'invalid_value',
    }
  }

  return {
    ok: true,
    updates: normalizedUpdates,
  }
}
