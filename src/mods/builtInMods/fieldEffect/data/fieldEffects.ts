import type { FieldEffectDefinition } from '@/domain/battle/types'

export const fieldEffectModFieldEffects: FieldEffectDefinition[] = [
  {
    id: 'emerald_domain',
    name: '翡翠领域',
    iconId: 'emerald_domain',
    flavorDescription: '翠色涟漪覆盖战场，能量缓缓流动。',
    detailDescription: '场地效果：借用基础防御强化模板。',
    type: 'status',
    statusEffectId: 'guard_ice_buff',
  },
  {
    id: 'crimson_domain',
    name: '赤红领域',
    iconId: 'crimson_domain',
    flavorDescription: '炽红火纹映出锋芒，进攻意志被激发。',
    detailDescription: '场地效果：借用基础攻击强化模板。',
    type: 'status',
    statusEffectId: 'battle_focus_buff',
  },
]
