import type { AtbMod } from '@/mods/runtime/types'

import { bulletTimeModManifest } from './manifest'

const bulletTimeMod: AtbMod = {
  manifest: bulletTimeModManifest,
  setup() {
    // 该 mod 当前仅提供配置与 UI 行为开关载体，无需注册运行时规则。
  },
}

export default bulletTimeMod
