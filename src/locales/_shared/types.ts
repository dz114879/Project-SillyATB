export interface LocaleMessageTree {
  [key: string]: string | LocaleMessageTree
}

export type LocaleMessageBundle = LocaleMessageTree
