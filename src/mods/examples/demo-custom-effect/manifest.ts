import {
  MOD_RUNTIME_API_VERSION,
  type ModManifest,
} from '@/mods/runtime/types'

export const demoCustomEffectManifest: ModManifest = {
  id: 'demo.custom-effect',
  version: '0.1.0',
  apiVersion: MOD_RUNTIME_API_VERSION,
  order: 100,
  name: 'Demo Custom Effect Mod',
  description: '注册 demo.boostActionGauge 与 demo.applyFieldState，自定义效果执行器示例。',
}
