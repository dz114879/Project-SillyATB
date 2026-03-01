import type { Skill } from '@/domain/battle/types'

import type { CustomDataBlock } from './types'

export const customSkills: CustomDataBlock<Skill> = {
  mode: 'append',
  items: [],
}
