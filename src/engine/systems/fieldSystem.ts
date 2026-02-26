import type {
  BattleState,
  FieldState,
} from '@/domain/battle/types'

export interface TickFieldStateResult {
  expired: boolean
  previous: FieldState | null
}

function normalizeRemainingTick(remaining: number): number {
  if (!Number.isFinite(remaining)) {
    return 0
  }

  return Math.max(0, Math.trunc(remaining))
}

export function tickFieldState(state: BattleState): TickFieldStateResult {
  const currentFieldState = state.fieldState

  if (!currentFieldState || currentFieldState.durationType !== 'tick') {
    return {
      expired: false,
      previous: null,
    }
  }

  currentFieldState.remaining = normalizeRemainingTick(currentFieldState.remaining) - 1

  if (currentFieldState.remaining > 0) {
    return {
      expired: false,
      previous: null,
    }
  }

  const previousFieldState = currentFieldState
  state.fieldState = null

  return {
    expired: true,
    previous: previousFieldState,
  }
}
