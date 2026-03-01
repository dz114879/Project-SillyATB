/**
 * 教学示例：Tick System
 * 演示如何在每 tick 执行自定义系统，并按条件触发示例行为。
 */
import type { AtbMod } from '@/mods/runtime/types'

import { demoTickSystemManifest } from './manifest'
import {
  DEMO_TICK_SYSTEM_ID,
  DEMO_TICK_SYSTEM_TRIGGER_TAG,
  demoHeartbeatWithSameTickEventSystem,
} from './systems/heartbeatWithSameTickEvent'

const demoTickSystemMod: AtbMod = {
  manifest: demoTickSystemManifest,
  setup(context) {
    // 注册 tick system：每 tick 执行一次，由系统内部自行判断触发条件。
    context.registerTickSystem(DEMO_TICK_SYSTEM_ID, demoHeartbeatWithSameTickEventSystem)

    context.log(
      'info',
      `已注册 tick system: ${DEMO_TICK_SYSTEM_ID}（仅当存在标签 ${DEMO_TICK_SYSTEM_TRIGGER_TAG} 时触发示例行为）。`,
    )

    // teardown：记录卸载信息（真实 unregister 由 runtime 自动回滚）。
    return () => {
      context.log('info', `已卸载 tick system: ${DEMO_TICK_SYSTEM_ID}`)
    }
  },
}

export default demoTickSystemMod
