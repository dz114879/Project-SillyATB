import type { BattleEventHandler } from '../types'
import {
  readCastSessionEffectPayload,
  resolvePendingCastSessionEffectTarget,
} from '../castSession/effectBridge'
import { interruptCharacterCasting } from '../skillEffects/interruptUtils'

export const handleInterruptEvent: BattleEventHandler = (event, context) => {
  const castSessionPayload = readCastSessionEffectPayload(event.payload)
  const reason = typeof event.payload?.reason === 'string' ? event.payload.reason : '未知原因'
  let interruptedCount = 0

  for (const targetId of event.targetIds) {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      if (castSessionPayload) {
        const targetLabel = typeof targetId === 'number' ? targetId : 'unknown'
        resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
          targetId,
          success: false,
          error: {
            code: 'target_not_available',
            detail: `目标 ${targetLabel} 当前不可用，无法打断。`,
          },
        })
      }
      continue
    }

    const interruptResult = interruptCharacterCasting({
      sourceEvent: event,
      context,
      target,
      reason,
    })

    if (interruptResult.success) {
      interruptedCount += 1
    }

    if (castSessionPayload) {
      if (interruptResult.success) {
        resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
          targetId: target.id,
          success: true,
          data: {
            interrupted: true,
          },
        })
      } else {
        resolvePendingCastSessionEffectTarget(event, context, castSessionPayload, {
          targetId: target.id,
          success: false,
          error: {
            code: interruptResult.errorCode ?? 'interrupt_failed',
            detail: interruptResult.errorDetail ?? `${target.name} 打断失败。`,
          },
        })
      }
    }
  }

  return {
    metadata: {
      interruptedCount,
    },
  }
}
