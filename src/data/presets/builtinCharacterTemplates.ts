import type {
  AllyCharacterTemplate,
  EnemyCharacterTemplate,
} from '@/domain/battle/types'

export const BUILTIN_ALLY_CHARACTER_TEMPLATES: AllyCharacterTemplate[] = [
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
    ],
  },
]

export const BUILTIN_ENEMY_CHARACTER_TEMPLATES: EnemyCharacterTemplate[] = [
  {
    id: 2,
    name: '训练木桩',
    role: 'enemy',
    position: 800,
    size: 40,
    flavorDescription: '供训练使用的木质假人。\n沉默但耐打，是检验技能循环的理想对象。',
    targetRange: 500,
    baseStats: {
      maxHP: 1800,
      maxMP: 9999,
      SPD: 65,
      ATK: 20,
      DEF: 120,
      AGI: 70,
      HIT: 90,
      reach: 50,
      moveSpeed: 80,
      defenseEfficiency: 0.5,
    },
    skillIds: ['basic_slash', 'arcane_silence', 'tripwire_snare', 'guard_ice', 'battle_focus'],
    entryAutoCastSkillIds: ['guard_ice'],
    ai: {
      mode: 'simple',
      simple: {
        cycle: [
          {
            type: 'fixedSkill',
            skillId: 'basic_slash',
          },
          {
            type: 'skillIdPool',
            skillIds: ['arcane_silence', 'tripwire_snare'],
          },
          {
            type: 'skillIdPool',
            skillIds: ['guard_ice', 'battle_focus'],
          },
        ],
      },
      distance: {
        enabled: true,
        defaultMode: 'aggressive', // aggressive | balanced | cautious | escape
        modeStrategy: 'fixed',   // fixed | conditional
  },
    },
  },
]
