/**
 * 教学示例：Command Rule
 * 演示如何在 setup 中注册命令校验规则，并在 teardown 时自动卸载。
 */
import type { AtbMod } from '@/mods/runtime/types'

import { demoCommandRuleManifest } from './manifest'
import {
  DEMO_COMMAND_RULE_ID,
  DEMO_COMMAND_RULE_BLOCK_TAG,
  demoBlockCastWhenTaggedRule,
} from './rules/blockCastWhenTagged'

const demoCommandRuleMod: AtbMod = {
  manifest: demoCommandRuleManifest,
  setup(context) {
    // 注册 command rule：当施法者拥有指定标签时，阻断施法。
    context.registerCommandRule(DEMO_COMMAND_RULE_ID, demoBlockCastWhenTaggedRule)

    context.log(
      'info',
      `已注册 command rule: ${DEMO_COMMAND_RULE_ID}（当施法者拥有标签 ${DEMO_COMMAND_RULE_BLOCK_TAG} 时生效）。`,
    )

    // teardown：记录卸载信息（真实 unregister 由 runtime 自动回滚）。
    return () => {
      context.log('info', `已卸载 command rule: ${DEMO_COMMAND_RULE_ID}`)
    }
  },
}

export default demoCommandRuleMod
