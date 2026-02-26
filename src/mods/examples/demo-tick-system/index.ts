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
    context.registerTickSystem(DEMO_TICK_SYSTEM_ID, demoHeartbeatWithSameTickEventSystem)

    context.log(
      'info',
      `已注册 tick system: ${DEMO_TICK_SYSTEM_ID}（仅当存在标签 ${DEMO_TICK_SYSTEM_TRIGGER_TAG} 时触发示例行为）。`,
    )

    return () => {
      context.log('info', `已卸载 tick system: ${DEMO_TICK_SYSTEM_ID}`)
    }
  },
}

export default demoTickSystemMod
