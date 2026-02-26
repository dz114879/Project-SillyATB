import { composeLocaleBundle } from './_shared/composeLocale'
import type { LocaleMessageBundle } from './_shared/types'
import { enUSBattle } from './en-US/battle'
import { enUSCore } from './en-US/core'
import { enUSDebug } from './en-US/debug'
import { enUSSettings } from './en-US/settings'

const enUS: LocaleMessageBundle = composeLocaleBundle([
  enUSCore,
  enUSBattle,
  enUSSettings,
  enUSDebug,
])

export default enUS
