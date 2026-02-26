import type { LocaleMessageBundle } from './types'

export function composeLocaleBundle(parts: ReadonlyArray<LocaleMessageBundle>): LocaleMessageBundle {
  return parts.reduce<LocaleMessageBundle>((bundle, part) => {
    Object.assign(bundle, part)
    return bundle
  }, {})
}
