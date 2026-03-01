/**
 * 教学示例：Custom Effect（最小示例）
 *
 * - 通过 mod.data 注入一条示例技能
 * - 在 setup 中注册对应 executor：demo.boostActionGauge
 */
import type { AtbMod } from '@/mods/runtime/types'

import { demoCustomEffectManifest } from './manifest'
import {
  DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
  executeDemoBoostActionGauge,
} from './executors/boostActionGauge'
import { demoCustomEffectSkills } from './data/skills'

const demoCustomEffectMod: AtbMod = {
  manifest: demoCustomEffectManifest,
  data: {
    // 教学示例：把“依赖 custom executor 的技能”随 mod 一起注入。
    skills: {
      mode: 'append',
      items: demoCustomEffectSkills,
    },
  },
  setup(context) {
    // 注册 custom effect executor，供 skills.ts 中同名 executorId 调用。
    context.registerCustomEffectExecutor(
      DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID,
      executeDemoBoostActionGauge,
    )

    context.log('info', `已注册 custom effect executor: ${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID}`)

    // teardown：记录卸载信息（真实 unregister 由 runtime 自动回滚）。
    return () => {
      context.log('info', `已卸载 custom effect executor: ${DEMO_BOOST_ACTION_GAUGE_EXECUTOR_ID}`)
    }
  },
}

export default demoCustomEffectMod
