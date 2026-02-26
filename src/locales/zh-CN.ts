import { composeLocaleBundle } from './_shared/composeLocale'
import type { LocaleMessageBundle } from './_shared/types'
import { zhCNBattle } from './zh-CN/battle'
import { zhCNCore } from './zh-CN/core'
import { zhCNDebug } from './zh-CN/debug'
import { zhCNSettings } from './zh-CN/settings'

const zhCN: LocaleMessageBundle = composeLocaleBundle([
  zhCNCore,
  zhCNBattle,
  zhCNSettings,
  zhCNDebug,
])

export default zhCN
