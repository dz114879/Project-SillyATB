import {
  readonly,
  ref,
  type Ref,
} from 'vue'

import type { BattleLocaleCode } from '@/domain/battle/types'
import enUS from '@/locales/en-US'
import zhCN from '@/locales/zh-CN'

export type LocaleCode = BattleLocaleCode

interface MessageTree {
  [key: string]: string | MessageTree
}

type Params = Record<string, string | number>

const LOCALE_TABLE: Record<LocaleCode, MessageTree> = {
  'zh-CN': zhCN as MessageTree,
  'en-US': enUS as MessageTree,
}

const activeLocale = ref<LocaleCode>('zh-CN')

function resolveMessage(messages: MessageTree, key: string): string | null {
  const paths = key.split('.')
  let current: string | MessageTree | undefined = messages

  for (const path of paths) {
    if (!current || typeof current === 'string') {
      return null
    }

    current = current[path]
  }

  if (typeof current !== 'string') {
    return null
  }

  return current
}

function interpolate(template: string, params?: Params): string {
  if (!params) {
    return template
  }

  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!(key in params)) {
      return `{${key}}`
    }

    return String(params[key])
  })
}

export function setI18nLocale(locale: LocaleCode): void {
  if (!(locale in LOCALE_TABLE)) {
    return
  }

  activeLocale.value = locale
}

export interface UseI18nResult {
  locale: Readonly<Ref<LocaleCode>>
  t: (key: string, params?: Params) => string
}

export function useI18n(): UseI18nResult {
  return {
    locale: readonly(activeLocale),
    t(key, params) {
      const messages = LOCALE_TABLE[activeLocale.value] ?? LOCALE_TABLE['zh-CN']
      const template = resolveMessage(messages, key)

      if (!template) {
        return key
      }

      return interpolate(template, params)
    },
  }
}
