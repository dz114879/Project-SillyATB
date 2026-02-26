import { GAUGE_MAX, GAUGE_MIN } from '../../domain/battle/constants'
import type { BattleLogMeta, Character, Skill } from '../../domain/battle/types'

export interface ChargeStateSyncResult {
  before: Character['chargeState']
  after: Character['chargeState']
  changed: boolean
}

export interface GaugeSystemContext {
  participants: Character[]
  currentTick: number
  appendLog?: (message: string, meta?: BattleLogMeta) => void
  onActionGaugeFull?: (
    participant: Character,
    gaugeSnapshot: { beforeActionGauge: number, afterActionGauge: number },
  ) => void
}

export function clampGauge(value: number): number {
  return Math.min(GAUGE_MAX, Math.max(GAUGE_MIN, value))
}

export function syncChargeStateAfterActionGaugeChange(participant: Character): ChargeStateSyncResult {
  const before = participant.chargeState

  if (before !== 'charging' && before !== 'ready') {
    return {
      before,
      after: before,
      changed: false,
    }
  }

  participant.chargeState = participant.actionGauge >= GAUGE_MAX ? 'ready' : 'charging'

  return {
    before,
    after: participant.chargeState,
    changed: before !== participant.chargeState,
  }
}

function findCurrentSkill(participant: Character): Skill | null {
  const command = participant.currentCommand

  if (!command) {
    return null
  }

  return participant.skillList.find((skill) => skill.id === command.skillId) ?? null
}

function canGainMoveGauge(participant: Character): boolean {
  if (participant.chargeState !== 'casting') {
    return true
  }

  const currentSkill = findCurrentSkill(participant)

  if (!currentSkill) {
    return false
  }

  return currentSkill.canMoveWhileCast
}

function getActionGaugeGain(participant: Character): number {
  return Math.max(1, Math.round(participant.computedStats.SPD))
}

function getMoveGaugeGain(participant: Character): number {
  return Math.max(1, Math.round(participant.computedStats.moveSpeed))
}

function getCastGaugeGain(participant: Character): number {
  const currentSkill = findCurrentSkill(participant)

  if (!currentSkill) {
    return 0
  }

  if (currentSkill.castTimeTick <= 0) {
    return GAUGE_MAX
  }

  return Math.max(1, Math.ceil(GAUGE_MAX / currentSkill.castTimeTick))
}

export function updateGauges(context: GaugeSystemContext): void {
  for (const participant of context.participants) {
    if (participant.isDefeated) {
      participant.actionGauge = GAUGE_MIN
      participant.moveGauge = GAUGE_MIN
      participant.castGauge = GAUGE_MIN
      participant.moveGaugeReadySinceTick = null
      continue
    }

    if (participant.chargeState === 'charging') {
      const previousActionGauge = participant.actionGauge
      participant.actionGauge = clampGauge(participant.actionGauge + getActionGaugeGain(participant))

      const syncResult = syncChargeStateAfterActionGaugeChange(participant)

      if (previousActionGauge < GAUGE_MAX && participant.actionGauge >= GAUGE_MAX && syncResult.after === 'ready') {
        participant.actionGauge = GAUGE_MAX
        context.appendLog?.(`${participant.name} 的行动槽已满，进入 ready。`)
        context.onActionGaugeFull?.(participant, {
          beforeActionGauge: previousActionGauge,
          afterActionGauge: participant.actionGauge,
        })
      }
    } else if (participant.chargeState === 'ready') {
      participant.actionGauge = GAUGE_MAX
    } else if (participant.chargeState === 'executing') {
      participant.actionGauge = GAUGE_MIN
    }

    if (canGainMoveGauge(participant)) {
      participant.moveGauge = clampGauge(participant.moveGauge + getMoveGaugeGain(participant))
    }

    if (participant.moveGauge >= GAUGE_MAX) {
      participant.moveGauge = GAUGE_MAX
      participant.moveGaugeReadySinceTick ??= context.currentTick
    } else {
      participant.moveGaugeReadySinceTick = null
    }

    if (participant.chargeState === 'casting') {
      participant.castGauge = clampGauge(participant.castGauge + getCastGaugeGain(participant))
    } else if (participant.castGauge !== GAUGE_MIN) {
      participant.castGauge = GAUGE_MIN
    }
  }
}
