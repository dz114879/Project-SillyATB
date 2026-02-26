import { storeToRefs } from 'pinia'
import { watch } from 'vue'

import { setI18nLocale } from '@/app/battle/useI18n'
import { useSettingsStore } from '@/store/settingsStore'

export function useAppLocaleSync(): void {
  const settingsStore = useSettingsStore()
  const {
    settingsValues,
  } = storeToRefs(settingsStore)

  watch(
    () => settingsValues.value['ui.locale'],
    (localeCode) => {
      setI18nLocale(localeCode === 'en-US' ? 'en-US' : 'zh-CN')
    },
    {
      immediate: true,
    },
  )
}
