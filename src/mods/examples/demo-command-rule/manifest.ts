import {
  MOD_RUNTIME_API_VERSION,
  type ModManifest,
} from '@/mods/runtime/types'

export const demoCommandRuleManifest: ModManifest = {
  id: 'demo.command-rule',
  version: '0.1.0',
  apiVersion: MOD_RUNTIME_API_VERSION,
  order: 110,
  name: 'Demo Command Rule Mod',
  description: '演示 registerCommandRule：当施法者带有 demo.command-rule.block-cast 标签时阻断施法。',
}
