import type { BattleEvent } from '../../domain/battle/types'
import { handleDamageApplyEvent } from './handlers/damageApplyHandler'
import { handleDefeatEvent } from './handlers/defeatHandler'
import { handleHealApplyEvent } from './handlers/healApplyHandler'
import { handleInterruptEvent } from './handlers/interruptHandler'
import { handleSkillCastStartEvent } from './handlers/skillCastStartHandler'
import {
  handleSkillEffectApplyEvent,
  handleSkillEffectStepEvent,
} from './handlers/skillEffectApplyHandler'
import type { BattleEventHandler, BattleEventHandlerContext } from './types'

interface DispatchBattleEventResult {
  handled: boolean
  metadata: Record<string, unknown>
}

const HANDLER_MAP: Partial<Record<BattleEvent['type'], BattleEventHandler>> = {
  DamageApply: handleDamageApplyEvent,
  Defeat: handleDefeatEvent,
  HealApply: handleHealApplyEvent,
  Interrupt: handleInterruptEvent,
  SkillCastStart: handleSkillCastStartEvent,
  SkillEffectApply: handleSkillEffectApplyEvent,
  SkillEffectStep: handleSkillEffectStepEvent,
}

export function dispatchBattleEvent(
  event: BattleEvent,
  context: BattleEventHandlerContext,
): DispatchBattleEventResult {
  const handler = HANDLER_MAP[event.type]

  if (!handler) {
    return {
      handled: false,
      metadata: {},
    }
  }

  const result = handler(event, context)

  return {
    handled: true,
    metadata: result.metadata ?? {},
  }
}
