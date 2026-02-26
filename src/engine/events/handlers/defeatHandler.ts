import type { BattleEventHandler } from '../types'

export const handleDefeatEvent: BattleEventHandler = (event, context) => {
  let defeatCount = 0

  for (const targetId of event.targetIds) {
    const target = context.getParticipantById(targetId)

    if (!target || target.isDefeated) {
      continue
    }

    target.isDefeated = true
    target.HP = 0
    target.actionGauge = 0
    target.moveGauge = 0
    target.castGauge = 0
    target.chargeState = 'charging'
    target.currentCommand = null
    target.recoveryRemainingTick = 0
    target.isMoving = false
    target.animState = 'die'
    defeatCount += 1

    context.cancelCastSessionsByCaster(target.id, 'defeated')

    context.appendSystemLog(`${target.name} 被击败。`)
  }

  return {
    metadata: {
      defeatCount,
    },
  }
}
