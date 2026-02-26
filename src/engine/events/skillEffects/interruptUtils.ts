import type {
  BattleEvent,
  Character,
} from '../../../domain/battle/types'
import type { BattleEventHandlerContext } from '../types'

export interface InterruptCharacterResult {
  success: boolean
  errorCode?: string
  errorDetail?: string
  interruptedSkillId?: string
}

interface InterruptCharacterOptions {
  sourceEvent: BattleEvent
  context: BattleEventHandlerContext
  target: Character | null
  reason: string
  interruptedSkillName?: string
}

export function interruptCharacterCasting(options: InterruptCharacterOptions): InterruptCharacterResult {
  const { target } = options

  if (!target || target.isDefeated) {
    return {
      success: false,
      errorCode: 'target_not_available',
      errorDetail: '目标当前不可用，无法打断。',
    }
  }

  if (target.chargeState !== 'casting') {
    return {
      success: false,
      errorCode: 'target_not_casting',
      errorDetail: `${target.name} 当前未处于吟唱状态。`,
    }
  }

  const interruptedSkillId = target.currentCommand?.skillId
  const interruptedSkill = interruptedSkillId ? target.skillList.find((skill) => skill.id === interruptedSkillId) : null
  const interruptedSkillName = options.interruptedSkillName ?? interruptedSkill?.name

  target.chargeState = 'charging'
  target.castGauge = 0
  target.actionGauge = 0
  target.currentCommand = null
  target.recoveryRemainingTick = 0
  target.isInterrupted = true

  options.context.cancelCastSessionsByCaster(target.id, 'interrupted')

  options.context.appendSystemLog(
    `${target.name} 的 ${interruptedSkillName ?? interruptedSkillId ?? '技能'} 被打断（${options.reason}）。`,
  )

  options.context.emitHook('onInterrupt', options.sourceEvent, {
    targetId: target.id,
    targetName: target.name,
    interruptedSkillId,
    reason: options.reason,
  })

  return {
    success: true,
    interruptedSkillId,
  }
}
