import {
  onBeforeUnmount,
  watch,
  type Ref,
} from 'vue'

import {
  playSoundEffect,
  preloadSoundEffects,
  stopAllActiveSoundEffects,
} from '../soundEffects/soundEffectPlayer'
import type { BattleEngine } from '@/engine/battleEngine'
import type { BattleHookContext } from '@/engine/hooks/hookBus'

export type { PlaySoundEffectOptions } from '../soundEffects/soundEffectPlayer'
export { playSoundEffect, preloadSoundEffects } from '../soundEffects/soundEffectPlayer'

function shouldPlayCastStartSound(context: BattleHookContext): boolean {
  return context.metadata?.instant === false
}

export interface UseBattleSoundEffectsOptions {
  engine: Ref<BattleEngine | null>
}

export function useBattleSoundEffects(options: UseBattleSoundEffectsOptions): void {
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

      preloadSoundEffects()

      unbindHooks = [
        engine.onHook('onCastStart', (context) => {
          if (!shouldPlayCastStartSound(context)) {
            return
          }

          playSoundEffect('castStart')
        }),
        engine.onHook('onAttackLanded', () => {
          playSoundEffect('hit')
        }),
        engine.onHook('onAllyActionGaugeFull', () => {
          playSoundEffect('fullCharge')
        }),
      ]
    },
    {
      immediate: true,
    },
  )

  onBeforeUnmount(() => {
    stopEngineWatch()
    releaseHooks()
    stopAllActiveSoundEffects()
  })
}
