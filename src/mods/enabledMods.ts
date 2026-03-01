import type { BattleSettingDefinition } from '@/domain/settings/types'
import type { AtbMod } from './runtime/types'

import dodgeAndCritMod from './builtInMods/dodgeAndCrit'
import { dodgeAndCritSettings } from './builtInMods/dodgeAndCrit/settings'
import { fieldEffectSettings } from './builtInMods/fieldEffect/settings'
import demoCommandRuleMod from './examples/demo-command-rule'
import demoCustomEffectMod from './examples/demo-custom-effect'
import demoEmptyLifecycleMod from './examples/demo-empty-lifecycle'
import demoTickSystemMod from './examples/demo-tick-system'

export const enabledMods: AtbMod[] = [
  // 在这里导入并添加需要启用的 mod。
  // 例：import dodgeAndCrit from './dodgeAndCrit'
  // 然后把 dodgeAndCrit 填入数组。
  dodgeAndCritMod,
  demoCommandRuleMod,
  demoCustomEffectMod,
  demoEmptyLifecycleMod,
  demoTickSystemMod,
]

export const enabledModSettings: BattleSettingDefinition[] = [
  // 在这里合并已启用 mod 对应的 settings 定义。
  ...fieldEffectSettings,
  ...dodgeAndCritSettings,
]
