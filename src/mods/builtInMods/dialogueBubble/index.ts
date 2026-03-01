import type { AtbMod } from '@/mods/runtime/types'

import { dialogueBubbleModManifest } from './manifest'

const dialogueBubbleMod: AtbMod = {
  manifest: dialogueBubbleModManifest,
  setup() {
    // 该 mod 当前仅提供配置与 UI 行为开关载体，无需注册运行时规则。
  },
}

export default dialogueBubbleMod
