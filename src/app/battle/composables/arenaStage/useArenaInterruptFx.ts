import {
  onBeforeUnmount,
  reactive,
  watch,
  type Ref,
} from 'vue'

import type { Character } from '@/domain/battle/types'

const INTERRUPT_TEXT_DURATION_MS = 1200
const INTERRUPT_THROTTLE_MS = 260

export interface InterruptFxState {
  textKey: number
  showText: boolean
  cooldownUntil: number
  textTimerId: number | null
}

export interface UseArenaInterruptFxOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
}

function createInterruptFxState(): InterruptFxState {
  return {
    textKey: 0,
    showText: false,
    cooldownUntil: 0,
    textTimerId: null,
  }
}

function clearInterruptTimers(state: InterruptFxState): void {
  if (typeof window === 'undefined') {
    state.textTimerId = null
    return
  }

  if (state.textTimerId !== null) {
    window.clearTimeout(state.textTimerId)
    state.textTimerId = null
  }
}

function shouldTriggerInterruptFx(
  previousChargeState: Character['chargeState'] | undefined,
  nextChargeState: Character['chargeState'] | undefined,
  previousInterrupted: boolean,
  nextInterrupted: boolean,
): boolean {
  const interruptedOnCastingEnd =
    previousChargeState === 'casting'
    && nextChargeState !== 'casting'
    && nextInterrupted

  const interruptedFlagRaised = !previousInterrupted && nextInterrupted

  return interruptedOnCastingEnd || interruptedFlagRaised
}

export function useArenaInterruptFx(options: UseArenaInterruptFxOptions) {
  const allyInterruptFx = reactive(createInterruptFxState())
  const enemyInterruptFx = reactive(createInterruptFxState())

  function getInterruptFxState(role: 'ally' | 'enemy'): InterruptFxState {
    return role === 'ally' ? allyInterruptFx : enemyInterruptFx
  }

  function triggerInterruptFx(role: 'ally' | 'enemy'): void {
    const state = getInterruptFxState(role)
    const now = Date.now()

    if (now < state.cooldownUntil) {
      return
    }

    state.cooldownUntil = now + INTERRUPT_THROTTLE_MS

    clearInterruptTimers(state)

    state.showText = false

    if (typeof window === 'undefined') {
      state.textKey += 1
      state.showText = true
      return
    }

    window.requestAnimationFrame(() => {
      state.textKey += 1
      state.showText = true
    })

    state.textTimerId = window.setTimeout(() => {
      state.showText = false
      state.textTimerId = null
    }, INTERRUPT_TEXT_DURATION_MS)
  }

  watch(
    [
      () => options.allyParticipant.value?.chargeState,
      () => options.allyParticipant.value?.isInterrupted,
      () => options.enemyParticipant.value?.chargeState,
      () => options.enemyParticipant.value?.isInterrupted,
    ],
    (nextValues, previousValues) => {
      if (!previousValues) {
        return
      }

      const [
        allyChargeState,
        allyInterrupted,
        enemyChargeState,
        enemyInterrupted,
      ] = nextValues

      const [
        prevAllyChargeState,
        prevAllyInterrupted,
        prevEnemyChargeState,
        prevEnemyInterrupted,
      ] = previousValues

      if (shouldTriggerInterruptFx(
        prevAllyChargeState,
        allyChargeState,
        Boolean(prevAllyInterrupted),
        Boolean(allyInterrupted),
      )) {
        triggerInterruptFx('ally')
      }

      if (shouldTriggerInterruptFx(
        prevEnemyChargeState,
        enemyChargeState,
        Boolean(prevEnemyInterrupted),
        Boolean(enemyInterrupted),
      )) {
        triggerInterruptFx('enemy')
      }
    },
  )

  onBeforeUnmount(() => {
    clearInterruptTimers(allyInterruptFx)
    clearInterruptTimers(enemyInterruptFx)
  })

  return {
    allyInterruptFx,
    enemyInterruptFx,
  }
}
