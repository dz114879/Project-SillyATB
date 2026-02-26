import type { StatusEffect } from '@/domain/battle/types'
import type { CustomDataBlock } from './types'

const DEMO_COMMAND_RULE_BLOCK_STATUS: StatusEffect = {
  id: 'demo_command_rule_block_status',
  name: 'Mod Demo: 禁止施法标签',
  durationType: 'tick',
  duration: 300,
  sourceCharacterId: 0,
  tags: ['demo.command-rule.block-cast'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
}

const DEMO_TICK_SYSTEM_ENABLE_STATUS: StatusEffect = {
  id: 'demo_tick_system_enable_status',
  name: 'Mod Demo: TickSystem 启用标签',
  durationType: 'tick',
  duration: 300,
  sourceCharacterId: 0,
  tags: ['demo.tick-system.enable'],
  statModifiers: [],
  eventModifiers: [],
  visible: true,
}

export const customStatusEffects: CustomDataBlock<StatusEffect> = {
  mode: 'append',
  items: [
    DEMO_COMMAND_RULE_BLOCK_STATUS,
    DEMO_TICK_SYSTEM_ENABLE_STATUS,
  ],
}
