export type CustomDataMode = 'replace' | 'append'

export interface CustomDataBlock<T> {
  mode: CustomDataMode
  items: T[]
}
