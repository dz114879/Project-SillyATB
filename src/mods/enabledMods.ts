/**
 * Mod 启用白名单（运行时生效）
 *
 * - 通过 `enabled` 控制某个 mod 是否参与本次引擎实例。
 * - 对应 settings 请放在同一条目，确保“mod 开关”和“设置展示”语义一致。
 */
import type { BattleSettingDefinition } from '@/domain/settings/types'
import type { AtbMod } from './runtime/types'

import dodgeAndCritMod from './builtInMods/dodgeAndCrit'
import { dodgeAndCritSettings } from './builtInMods/dodgeAndCrit/settings'
import bulletTimeMod from './builtInMods/bulletTime'
import { bulletTimeSettings } from './builtInMods/bulletTime/settings'
import fieldEffectMod from './builtInMods/fieldEffect'
import { fieldEffectSettings } from './builtInMods/fieldEffect/settings'
import demoCommandRuleMod from './examples/demo-command-rule'
import dialogueBubbleMod from './builtInMods/dialogueBubble'
import { dialogueBubbleSettings } from './builtInMods/dialogueBubble/settings'
import demoCustomEffectMod from './examples/demo-custom-effect'
import demoEmptyLifecycleMod from './examples/demo-empty-lifecycle'
import demoTickSystemMod from './examples/demo-tick-system'

interface EnabledModEntry {
  enabled: boolean
  mod: AtbMod
  settings?: BattleSettingDefinition[]
}

const modEntries: EnabledModEntry[] = [
  // built-in：场地效果内容包（场地定义 + 场地技能 + custom executor）
  { enabled: true, mod: fieldEffectMod, settings: fieldEffectSettings },

  // built-in：命中/闪避/暴击规则示例
  { enabled: true, mod: dodgeAndCritMod, settings: dodgeAndCritSettings },

  // built-in：动态台词气泡
  { enabled: true, mod: dialogueBubbleMod, settings: dialogueBubbleSettings },

  // built-in：子弹时间控制
  { enabled: true, mod: bulletTimeMod, settings: bulletTimeSettings },

  // example：command rule 教学示例
  { enabled: true, mod: demoCommandRuleMod },

  // example：custom effect 教学示例（最小可运行）
  { enabled: true, mod: demoCustomEffectMod },

  // example：生命周期空壳示例
  { enabled: true, mod: demoEmptyLifecycleMod },

  // example：tick system 教学示例
  { enabled: true, mod: demoTickSystemMod },
]

// 仅输出已启用 mod，作为 createBattleEngine({ mods }) 的输入。
export const enabledMods: AtbMod[] = modEntries
  .filter((entry) => entry.enabled)
  .map((entry) => entry.mod)

// 仅输出“已启用且声明了 settings”的配置项，避免 UI 展示无效设置。
export const enabledModSettings: BattleSettingDefinition[] = modEntries.flatMap((entry) => {
  if (!entry.enabled || !entry.settings) {
    return []
  }

  return entry.settings
})
