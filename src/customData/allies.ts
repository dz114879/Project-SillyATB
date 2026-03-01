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
        'demo_custom_apply_field_emerald',
        'demo_custom_apply_field_crimson',
      ],
      dialogueBubble: {
        triggerChance: {
          battleStart: 1,
          random: 0.45,
          onCastStart: 0.7,
          onHitTaken: 0.55,
        },
        battleStart: [
          '状态确认，随时可以出发。',
          '侦查完成，开始行动。',
          '测试战斗开始对话3',
        ],
        random: [
          '保持呼吸，别乱节奏。',
          '观察对手动作……有破绽。',
          '别急，机会总会出现。',
          '测试战斗随机对话4',
        ],
        onCastStart: [
          {
            rule: {
              type: 'specificSkill',
              skillId: 'arcane_silence',
            },
            lines: ['封住你的咏唱！', '安静一点。'],
          },
          {
            rule: {
              type: 'skillId',
              skillIds: ['guard_ice', 'battle_focus', 'status_immunity_aegis'],
            },
            lines: ['先稳住阵脚。', '把状态拉满。'],
          },
          {
            rule: {
              type: 'skillTag',
              tags: ['mod', 'field'],
              matchMode: 'all',
            },
            lines: ['领域展开，地形归我。', '场地就位，优势在我。'],
          },
          {
            rule: {
              type: 'skillTag',
              tags: ['debuff', 'control'],
              matchMode: 'any',
            },
            lines: ['压住他，别给反击机会。'],
          },
        ],
        onHitTaken: [
          {
            rule: { type: 'specificSkill', skillId: 'basic_slash' },
            lines: ['被basic_slash命中1', '被basic_slash命中2'],
          },
          {
            rule: { type: 'skillTag', tags: ['control'], matchMode: 'any' },
            lines: ['被control tag命中1', '被control tag命中1'],
          },
          {
            rule: { type: 'skillTag', tags: ['magic', 'debuff'], matchMode: 'all' },
            lines: ['被magic and debuff tag命中1'],
          },
        ],
      },
    },
  ],
}
