import {
  MOD_RUNTIME_API_VERSION,
  type ModManifest,
} from '@/mods/runtime/types'

export const demoTickSystemManifest: ModManifest = {
  id: 'demo.tick-system',
  version: '0.1.0',
  apiVersion: MOD_RUNTIME_API_VERSION,
  order: 120,
  name: 'Demo Tick System Mod',
  description: '演示 registerTickSystem：按 tick 读取状态并在 sameTick 条件入队事件。',
}
