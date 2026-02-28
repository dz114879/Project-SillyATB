import {
  onBeforeUnmount,
  reactive,
  watch,
  type Ref,
} from 'vue'

import type { Character } from '@/domain/battle/types'
import type { BattleEngine } from '@/engine/battleEngine'

const INTERRUPT_TEXT_DURATION_MS = 1400
const INTERRUPT_THROTTLE_MS = 260

export type InterruptFxTextType = 'interrupted' | 'critical' | 'evaded'

export interface InterruptFxState {
  textType: InterruptFxTextType
  textKey: number
  showText: boolean
  cooldownUntil: number
  textTimerId: number | null
}

export interface UseArenaInterruptFxOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
  engine: Ref<BattleEngine | null>
}

function createInterruptFxState(): InterruptFxState {
  return {
    textType: 'interrupted',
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

  function triggerInterruptFx(role: 'ally' | 'enemy', textType: InterruptFxTextType): void {
    const state = getInterruptFxState(role)
    const now = Date.now()

    if (now < state.cooldownUntil) {
      return
    }

    state.textType = textType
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

  const resolveFxRoleByTargetId = (targetId: number | null): 'ally' | 'enemy' | null => {
    if (typeof targetId !== 'number') {
      return null
    }

    if (options.allyParticipant.value?.id === targetId) {
      return 'ally'
    }

    if (options.enemyParticipant.value?.id === targetId) {
      return 'enemy'
    }

    return null
  }

  const resolveHookTargetId = (payload: { event: { targetIds?: number[] }; metadata?: Record<string, unknown> }): number | null => {
    const metadataTargetId = payload.metadata?.targetId

    if (typeof metadataTargetId === 'number') {
      return metadataTargetId
    }

    const eventTargetId = payload.event.targetIds?.[0]

    return typeof eventTargetId === 'number' ? eventTargetId : null
  }

  const triggerFxByTargetId = (targetId: number | null, textType: InterruptFxTextType): void => {
    const role = resolveFxRoleByTargetId(targetId)

    if (!role) {
      return
    }

    triggerInterruptFx(role, textType)
  }

  let unbindHooks: Array<() => void> = []

  const releaseHooks = () => {
    unbindHooks.forEach((unbind) => {
      unbind()
    })

    unbindHooks = []
  }

  const stopEngineWatch = watch(
    () => options.engine.value,
    (engine) => {
      releaseHooks()

      if (!engine) {
        return
      }

      unbindHooks = [
        engine.onHook('onCritical', (context) => {
          triggerFxByTargetId(resolveHookTargetId(context), 'critical')
        }),
        engine.onHook('onAttackMiss', (context) => {
          triggerFxByTargetId(resolveHookTargetId(context), 'evaded')
        }),
      ]
    },
    {
      immediate: true,
    },
  )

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
        triggerInterruptFx('ally', 'interrupted')
      }

      if (shouldTriggerInterruptFx(
        prevEnemyChargeState,
        enemyChargeState,
        Boolean(prevEnemyInterrupted),
        Boolean(enemyInterrupted),
      )) {
        triggerInterruptFx('enemy', 'interrupted')
      }
    },
  )

  onBeforeUnmount(() => {
    stopEngineWatch()
    releaseHooks()
    clearInterruptTimers(allyInterruptFx)
    clearInterruptTimers(enemyInterruptFx)
  })

  return {
    allyInterruptFx,
    enemyInterruptFx,
  }
}
