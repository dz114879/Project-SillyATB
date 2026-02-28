import type { AtbMod } from '@/mods/runtime/types'

import { demoCustomEffectManifest } from './manifest'
import {
  DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
  executeDemoBoostActionGauge,
} from './executors/boostActionGauge'
import {
  DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
  executeDemoApplyFieldState,
} from './executors/applyFieldState'
import { demoCustomEffectSkills } from './data/skills'

const demoCustomEffectMod: AtbMod = {
  manifest: demoCustomEffectManifest,
  data: {
    skills: {
      mode: 'append',
      items: demoCustomEffectSkills,
    },
  },
  setup(context) {
    context.registerCustomEffectExecutor(
      DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
      executeDemoBoostActionGauge,
    )

    context.log('info', `已注册 custom effect executor: ${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID}`)

    context.registerCustomEffectExecutor(
      DEMO_APPLY_FIELD_STATE_EXECUTOR_ID,
      executeDemoApplyFieldState,
    )

    context.log('info', `已注册 custom effect executor: ${DEMO_APPLY_FIELD_STATE_EXECUTOR_ID}`)

    return () => {
      context.log('info', `已卸载 custom effect executor: ${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID}`)
      context.log('info', `已卸载 custom effect executor: ${DEMO_APPLY_FIELD_STATE_EXECUTOR_ID}`)
    }
  },
}

export default demoCustomEffectMod
