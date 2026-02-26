import type { EnemyCharacterTemplate } from '@/domain/battle/types'

import type { CustomDataBlock } from './types'

export const customEnemies: CustomDataBlock<EnemyCharacterTemplate> = {
  mode: 'append',
  items: [],
}
