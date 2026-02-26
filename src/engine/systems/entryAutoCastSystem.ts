import type {
  BattleEvent,
  BattleLogMeta,
  Character,
  Skill,
} from '../../domain/battle/types'
import { getSkillById } from '../../data/registry'
import {
  calculateEffectiveDistance,
  resolveAvailableTargetsByType,
} from './commandSystem'

type CreateEvent = (
  type: BattleEvent['type'],
  actorId: number,
  targetIds: number[],
  skillId?: string,
  payload?: Record<string, unknown>,
) => BattleEvent

export interface EntryAutoCastSystemOptions {
  participants: Character[]
  createEvent: CreateEvent
  enqueueEvent: (event: BattleEvent) => void
  appendSystemLog: (message: string, meta?: BattleLogMeta) => void
  random: () => number
}

export interface EntryAutoCastSystemResult {
  attemptedCount: number
  queuedEventCount: number
  failedCount: number
}

interface TargetResolveSuccess {
  ok: true
  targetIds: number[]
}

interface TargetResolveFailure {
  ok: false
  reason: string
}

type TargetResolveResult = TargetResolveSuccess | TargetResolveFailure

function clampRandom(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  if (value <= 0) {
    return 0
  }

  if (value >= 1) {
    return 0.999999999
  }

  return value
}

function resolveSkillFromCasterOrLibrary(caster: Character, skillId: string): Skill | null {
  const learnedSkill = caster.skillList.find((skill) => skill.id === skillId)

  if (learnedSkill) {
    return learnedSkill
  }

  return getSkillById(skillId)
}

function resolveEntryAutoCastTargets(
  participants: Character[],
  caster: Character,
  skill: Skill,
  random: () => number,
): TargetResolveResult {
  if (skill.targetType === 'none') {
    return {
      ok: true,
      targetIds: [],
    }
  }

  if (skill.targetType === 'self') {
    return {
      ok: true,
      targetIds: [caster.id],
    }
  }

  const candidates = resolveAvailableTargetsByType(participants, caster, skill.targetType)

  if (candidates.length === 0) {
    return {
      ok: false,
      reason: `技能 ${skill.name} 没有可用目标。`,
    }
  }

  if (skill.targetType === 'singleEnemy') {
    const randomValue = clampRandom(random())
    const index = Math.floor(randomValue * candidates.length)
    const selected = candidates[index]

    if (!selected) {
      return {
        ok: false,
        reason: `技能 ${skill.name} 随机目标解算失败。`,
      }
    }

    return {
      ok: true,
      targetIds: [selected.id],
    }
  }

  if (skill.targetType === 'singleAlly') {
    const selected = [...candidates].sort((left, right) => left.id - right.id)[0]

    if (!selected) {
      return {
        ok: false,
        reason: `技能 ${skill.name} 没有可用己方目标。`,
      }
    }

    return {
      ok: true,
      targetIds: [selected.id],
    }
  }

  return {
    ok: true,
    targetIds: candidates.map((candidate) => candidate.id),
  }
}

function validateEntryAutoCastRange(
  caster: Character,
  skill: Skill,
  targets: Character[],
): string | null {
  if (targets.length === 0 || skill.targetType === 'none' || skill.targetType === 'self') {
    return null
  }

  for (const target of targets) {
    const rawDistance = Math.abs(caster.position - target.position)

    if (rawDistance < skill.minRange) {
      return `自动目标 ${target.name} 距离过近（实际距离 ${rawDistance.toFixed(0)}，技能最小距离 ${skill.minRange}）。`
    }

    const effectiveDistance = calculateEffectiveDistance(caster, target)

    if (effectiveDistance > skill.maxRange) {
      return `自动目标 ${target.name} 距离过远（有效距离 ${effectiveDistance.toFixed(0)}，技能最大距离 ${skill.maxRange}）。`
    }
  }

  return null
}

function formatTargetNames(participants: Character[], targetIds: number[]): string {
  if (targetIds.length === 0) {
    return '无目标'
  }

  return targetIds
    .map((targetId) => participants.find((participant) => participant.id === targetId)?.name ?? `#${targetId}`)
    .join('、')
}

export function enqueueEntryAutoCastEvents(options: EntryAutoCastSystemOptions): EntryAutoCastSystemResult {
  let attemptedCount = 0
  let queuedEventCount = 0
  let failedCount = 0

  for (const caster of options.participants) {
    if (caster.isDefeated) {
      continue
    }

    for (const skillId of caster.entryAutoCastSkillIds) {
      attemptedCount += 1

      const skill = resolveSkillFromCasterOrLibrary(caster, skillId)

      if (!skill) {
        failedCount += 1
        options.appendSystemLog(`开场被动施放失败：${caster.name} 未找到技能 ${skillId}（角色技能与全局技能库均不存在）。`)
        continue
      }

      const targetResolveResult = resolveEntryAutoCastTargets(options.participants, caster, skill, options.random)

      if (!targetResolveResult.ok) {
        failedCount += 1
        options.appendSystemLog(`开场被动施放失败：${caster.name} -> ${skill.name}，原因：${targetResolveResult.reason}`)
        continue
      }

      const targets = targetResolveResult.targetIds
        .map((targetId) => options.participants.find((participant) => participant.id === targetId))
        .filter((target): target is Character => target !== undefined)
      const rangeFailureReason = validateEntryAutoCastRange(caster, skill, targets)

      if (rangeFailureReason) {
        failedCount += 1
        options.appendSystemLog(`开场被动施放失败：${caster.name} -> ${skill.name}，原因：${rangeFailureReason}`)
        continue
      }

      options.enqueueEvent(
        options.createEvent('SkillEffectApply', caster.id, targetResolveResult.targetIds, skill.id, {
          trigger: 'entry_auto_cast',
          castMode: 'entryPassive',
        }),
      )
      queuedEventCount += 1

      options.appendSystemLog(
        `开场被动施放：${caster.name} 自动触发 ${skill.name}，目标：${formatTargetNames(options.participants, targetResolveResult.targetIds)}。`,
      )
    }
  }

  return {
    attemptedCount,
    queuedEventCount,
    failedCount,
  }
}
