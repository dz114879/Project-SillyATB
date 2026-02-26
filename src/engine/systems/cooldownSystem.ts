import type { BattleLogMeta, Character } from '../../domain/battle/types'

export interface CooldownSystemContext {
  participants: Character[]
  appendLog?: (message: string, meta?: BattleLogMeta) => void
}

function tickCooldownMap(participant: Character): void {
  const entries = Object.entries(participant.cooldownMap)

  for (const [skillId, remaining] of entries) {
    if (remaining <= 0) {
      delete participant.cooldownMap[skillId]
      continue
    }

    const next = remaining - 1

    if (next <= 0) {
      delete participant.cooldownMap[skillId]
      continue
    }

    participant.cooldownMap[skillId] = next
  }
}

function tickRecovery(participant: Character, appendLog?: (message: string, meta?: BattleLogMeta) => void): void {
  if (participant.chargeState !== 'executing') {
    participant.recoveryRemainingTick = 0
    return
  }

  if (participant.recoveryRemainingTick <= 0) {
    participant.chargeState = 'charging'
    participant.currentCommand = null
    participant.recoveryRemainingTick = 0
    return
  }

  participant.recoveryRemainingTick -= 1

  if (participant.recoveryRemainingTick > 0) {
    return
  }

  participant.recoveryRemainingTick = 0
  participant.chargeState = 'charging'
  participant.currentCommand = null
  appendLog?.(`${participant.name} 后摇结束，回到 charging。`)
}

export function updateCooldowns(context: CooldownSystemContext): void {
  for (const participant of context.participants) {
    tickCooldownMap(participant)

    if (participant.isDefeated) {
      participant.recoveryRemainingTick = 0
      participant.chargeState = 'charging'
      participant.currentCommand = null
      continue
    }

    tickRecovery(participant, context.appendLog)
  }
}
