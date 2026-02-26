import {
  watch,
  type Ref,
} from 'vue'

import type {
  BattleLocaleCode,
  BattleThemeCode,
} from '@/domain/battle/types'
import type {
  BattleSettingValue,
  BattleSettingsValueMap,
} from '@/domain/settings/types'

import { setI18nLocale } from '../../useI18n'

export function applyTheme(themeCode: BattleThemeCode): void {
  if (typeof document === 'undefined') {
    return
  }

  const rootElement = document.documentElement

  if (themeCode === 'default') {
    rootElement.removeAttribute('data-atb-theme')
    return
  }

  rootElement.setAttribute('data-atb-theme', themeCode)
}

export function normalizeLocaleCode(value: BattleSettingValue): BattleLocaleCode {
  if (value === 'en-US') {
    return 'en-US'
  }

  return 'zh-CN'
}

export function normalizeThemeCode(value: BattleSettingValue): BattleThemeCode {
  if (value === 'dark') {
    return 'dark'
  }

  return 'default'
}

interface UseSettingUiEffectsOptions {
  settingsValues: Ref<BattleSettingsValueMap>
}

export function useSettingUiEffects(options: UseSettingUiEffectsOptions): void {
  watch(
    () => options.settingsValues.value['ui.locale'],
    (localeCode) => {
      setI18nLocale(normalizeLocaleCode(localeCode ?? 'zh-CN'))
    },
    {
      immediate: true,
    },
  )

  watch(
    () => options.settingsValues.value['ui.theme'],
    (themeCode) => {
      applyTheme(normalizeThemeCode(themeCode ?? 'default'))
    },
    {
      immediate: true,
    },
  )
}
