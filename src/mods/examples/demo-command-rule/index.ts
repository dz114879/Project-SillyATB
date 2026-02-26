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
    context.registerCommandRule(DEMO_COMMAND_RULE_ID, demoBlockCastWhenTaggedRule)

    context.log(
      'info',
      `已注册 command rule: ${DEMO_COMMAND_RULE_ID}（当施法者拥有标签 ${DEMO_COMMAND_RULE_BLOCK_TAG} 时生效）。`,
    )

    return () => {
      context.log('info', `已卸载 command rule: ${DEMO_COMMAND_RULE_ID}`)
    }
  },
}

export default demoCommandRuleMod
