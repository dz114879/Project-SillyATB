import {
  MOD_RUNTIME_API_VERSION,
  type ModManifest,
} from '@/mods/runtime/types'

export const dialogueBubbleModManifest: ModManifest = {
  id: 'mod.dialogueBubble',
  version: '0.1.0',
  apiVersion: MOD_RUNTIME_API_VERSION,
  order: 60,
  name: '动态台词气泡',
  description: '为战斗角色提供战斗开始/施法/受击/随机触发的动态台词气泡。',
}
