import type { AllyCharacterTemplate } from '@/domain/battle/types'

import type { CustomDataBlock } from './types'

export const customAllies: CustomDataBlock<AllyCharacterTemplate> = {
  mode: 'replace',
  items: [
    {
      id: 1,
      name: '冒险者',
      role: 'ally',
      position: 200,
      size: 40,
      flavorDescription: '常年奔走于边境与遗迹之间的自由冒险者。\n擅长在攻守之间快速切换，寻找战机。',
      targetRange: 100,
      baseStats: {
        maxHP: 1200,
        maxMP: 260,
        SPD: 70,
        ATK: 120,
        DEF: 95,
        AGI: 85,
        HIT: 95,
        reach: 60,
        moveSpeed: 100,
        defenseEfficiency: 0.5,
      },
      skillIds: [
        'basic_slash',
        'arcane_silence',
        'guard_ice',
        'battle_focus',
        'regen_tide',
        'thorn_barrier',
        'status_immunity_aegis',
        'tripwire_snare',
        'volatile_mark',
        'tactical_escape',
        'purge_wave',
        'demo_custom_boost_action_gauge',
        'demo_custom_apply_field_emerald',
        'demo_custom_apply_field_crimson',
      ],
    },
  ],
}
