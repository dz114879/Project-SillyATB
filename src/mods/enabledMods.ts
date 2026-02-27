import type { BattleSettingDefinition } from '@/domain/settings/types'
import type { AtbMod } from './runtime/types'

export const enabledMods: AtbMod[] = [
  // 在这里导入并添加需要启用的 mod。
  // 例：import dodgeAndCrit from './dodgeAndCrit'
  // 然后把 dodgeAndCrit 填入数组。
]

export const enabledModSettings: BattleSettingDefinition[] = [
  // 在这里合并已启用 mod 对应的 settings 定义。
]
