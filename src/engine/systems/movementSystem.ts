import {
  GAUGE_MAX,
  MAX_MOVE_DISTANCE_PER_ACTION,
} from '../../domain/battle/constants'
import type {
  BattleLogMeta,
  Character,
  FieldState,
  Skill,
} from '../../domain/battle/types'
import type { BattleSettingValue } from '../../domain/settings/types'
import { createHiddenStatusLogMeta } from '../logMeta'
import {
  consumeStatusEffectStack,
  findFailNextMoveControl,
  getStatusEffectStackCount,
} from './statusSystem'
import { resolveNonOverlapPosition } from './positionSystem'

export interface MovementSystemContext {
  participants: Character[]
  currentTick: number
  fieldState?: FieldState | null
  getSettingValue?: (settingId: string) => BattleSettingValue | undefined
  appendLog?: (message: string, meta?: BattleLogMeta) => void
}

function findCurrentSkill(participant: Character): Skill | null {
  const command = participant.currentCommand

  if (!command) {
    return null
  }

  return participant.skillList.find((skill) => skill.id === command.skillId) ?? null
}

function canMove(participant: Character): boolean {
  if (participant.isDefeated) {
    return false
  }

  if (participant.chargeState === 'executing') {
    return false
  }

  if (participant.chargeState !== 'casting') {
    return true
  }

  const currentSkill = findCurrentSkill(participant)

  if (!currentSkill) {
    return false
  }

  return currentSkill.canMoveWhileCast
}

function getOpponent(participants: Character[], self: Character): Character | null {
  return participants.find((participant) => participant.id !== self.id && !participant.isDefeated) ?? null
}

function getDesiredDistance(self: Character, opponent: Character): number {
  const minDistance = self.size + opponent.size

  return Math.max(minDistance, self.targetRange)
}

export function updateMovement(context: MovementSystemContext): void {
  for (const participant of context.participants) {
    participant.isMoving = false
  }

  const orderedParticipants = [...context.participants].sort((left, right) => {
    const agiDiff = right.computedStats.AGI - left.computedStats.AGI

    if (agiDiff !== 0) {
      return agiDiff
    }

    return left.id - right.id
  })

  for (const participant of orderedParticipants) {
    if (!canMove(participant)) {
      continue
    }

    const opponent = getOpponent(context.participants, participant)

    if (!opponent) {
      continue
    }

    const currentDistance = Math.abs(participant.position - opponent.position)
    const desiredDistance = getDesiredDistance(participant, opponent)

    if (currentDistance === desiredDistance) {
      continue
    }

    const selfIsLeft = participant.position <= opponent.position
    const movingCloser = currentDistance > desiredDistance
    const moveDirection = movingCloser
      ? selfIsLeft
        ? 1
        : -1
      : selfIsLeft
        ? -1
        : 1

    const distanceGap = Math.abs(currentDistance - desiredDistance)
    const moveDistance = Math.min(MAX_MOVE_DISTANCE_PER_ACTION, distanceGap)

    if (moveDistance <= 0) {
      continue
    }

    if (participant.moveGauge < GAUGE_MAX) {
      continue
    }

    const readySinceTick = participant.moveGaugeReadySinceTick
    if (readySinceTick === null || context.currentTick <= readySinceTick) {
      continue
    }

    const failNextMoveControl = findFailNextMoveControl(
      participant,
      context.fieldState,
      context.getSettingValue,
    )

    if (failNextMoveControl) {
      participant.moveGauge = 0
      participant.moveGaugeReadySinceTick = null

      if (failNextMoveControl.consumeStack && failNextMoveControl.sourceStatusEffect) {
        const stackConsumeResult = consumeStatusEffectStack(participant, failNextMoveControl.sourceStatusEffect.id)
        const previousStacks = getStatusEffectStackCount(failNextMoveControl.sourceStatusEffect)
        const remainStacks = stackConsumeResult.nextStacks

        context.appendLog?.(
          `${participant.name} 受 ${failNextMoveControl.sourceName} 影响，本次移动失败（层数 ${previousStacks} -> ${remainStacks}）。`,
          createHiddenStatusLogMeta(failNextMoveControl.sourceStatusEffect),
        )

        if (stackConsumeResult.removed && stackConsumeResult.statusEffect) {
          context.appendLog?.(
            `${participant.name} 的状态 ${stackConsumeResult.statusEffect.name} 已结束（移动失败层数耗尽）。`,
            createHiddenStatusLogMeta(stackConsumeResult.statusEffect),
          )
        }
      } else {
        context.appendLog?.(
          `${participant.name} 受 ${failNextMoveControl.sourceName} 影响，本次移动失败。`,
          { topic: 'field.state' },
        )
      }

      continue
    }

    const minDistance = participant.size + opponent.size
    const previousPosition = participant.position
    const candidatePosition = previousPosition + moveDirection * moveDistance
    const nextPosition = resolveNonOverlapPosition({
      previousPosition,
      candidatePosition,
      opponentPosition: opponent.position,
      minDistance,
    })

    const actualMoveDistance = Math.abs(nextPosition - previousPosition)

    if (actualMoveDistance <= 0) {
      continue
    }

    participant.moveGauge = 0
    participant.moveGaugeReadySinceTick = null
    participant.isMoving = true
    participant.position = nextPosition

    const actionText = participant.position > previousPosition ? '向右移动' : '向左移动'
    context.appendLog?.(
      `${participant.name} ${actionText} ${actualMoveDistance.toFixed(0)}，位置=${participant.position.toFixed(0)}。`,
    )
  }
}

export function syncAnimState(participants: Character[]): void {
  for (const participant of participants) {
    if (participant.isDefeated) {
      participant.animState = 'die'
      continue
    }

    if (participant.isMoving) {
      participant.animState = 'run'
      continue
    }

    if (participant.chargeState === 'casting') {
      participant.animState = 'cast'
      continue
    }

    if (participant.chargeState === 'executing') {
      participant.animState = 'attack'
      continue
    }

    participant.animState = 'stand'
  }
}
