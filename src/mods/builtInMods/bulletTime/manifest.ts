import {
  MOD_RUNTIME_API_VERSION,
  type ModManifest,
} from '@/mods/runtime/types'

export const bulletTimeModManifest: ModManifest = {
  id: 'mod.bulletTime',
  version: '0.1.0',
  apiVersion: MOD_RUNTIME_API_VERSION,
  order: 55,
  name: '子弹时间',
  description: '提供手动/自动子弹时间控制及相关设置项。',
}
