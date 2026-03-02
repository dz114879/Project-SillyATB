import {
  MOD_RUNTIME_API_VERSION,
  type AtbMod,
} from '@/mods/runtime/types'

import { fieldEffectModFieldEffects } from './data/fieldEffects'
import { fieldEffectModSkills } from './data/skills'
import {
  MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
  executeModFieldEffectApplyFieldState,
} from './executors/applyFieldState'

const fieldEffectMod: AtbMod = {
  manifest: {
    id: 'mod.fieldEffect',
    version: '0.1.0',
    apiVersion: MOD_RUNTIME_API_VERSION,
    order: 40,
    name: '场地效果扩展',
    description: '提供场地效果定义、场地技能与场地 custom executor。',
  },
  data: {
    fieldEffects: {
      mode: 'append',
      items: fieldEffectModFieldEffects,
    },
    skills: {
      mode: 'append',
      items: fieldEffectModSkills,
    },
  },
  setup(context) {
    context.registerCustomEffectExecutor(
      MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID,
      executeModFieldEffectApplyFieldState,
    )

    context.log('info', `已注册 custom effect executor: ${MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID}`)

    return () => {
      context.log('info', `已卸载 custom effect executor: ${MOD_FIELD_EFFECT_APPLY_FIELD_STATE_EXECUTOR_ID}`)
    }
  },
}

export default fieldEffectMod
