import type { SkillTargetType } from '../../../domain/battle/enums'
import type { Character, Skill } from '../../../domain/battle/types'
import type { CommandTargetResolveResult, CommandValidationFailure } from './types'
import { getCharacterById } from './lookup'

export function resolveAvailableTargetsByType(
  participants: Character[],
  caster: Character,
  targetType: SkillTargetType,
): Character[] {
  const aliveParticipants = participants.filter((participant) => !participant.isDefeated)

  if (targetType === 'none') {
    return []
  }

  if (targetType === 'self') {
    return caster.isDefeated ? [] : [caster]
  }

  if (targetType === 'singleEnemy' || targetType === 'allEnemies') {
    return aliveParticipants.filter((participant) => participant.role !== caster.role)
  }

  if (targetType === 'singleAlly' || targetType === 'allAllies') {
    return aliveParticipants.filter((participant) => participant.role === caster.role)
  }

  return []
}

export function resolveTargetsByType(
  participants: Character[],
  caster: Character,
  targetType: SkillTargetType,
  targetIds: number[],
): CommandTargetResolveResult {
  if (targetType === 'none') {
    return { ok: true, targets: [] }
  }

  if (targetType === 'self') {
    if (targetIds.length > 1 || (targetIds.length === 1 && targetIds[0] !== caster.id)) {
      return {
        ok: false,
        reason: 'self 技能目标必须是施法者自身。',
        targets: [],
      }
    }

    return {
      ok: true,
      targets: [caster],
    }
  }

  const resolvedTargets = targetIds
    .map((targetId) => getCharacterById(participants, targetId))
    .filter((target): target is Character => target !== null)

  if (resolvedTargets.length !== targetIds.length) {
    return {
      ok: false,
      reason: '存在无效目标。',
      targets: [],
    }
  }

  if (resolvedTargets.some((target) => target.isDefeated)) {
    return {
      ok: false,
      reason: '目标已退场。',
      targets: [],
    }
  }

  if (targetType === 'singleEnemy') {
    if (resolvedTargets.length !== 1) {
      return {
        ok: false,
        reason: 'singleEnemy 技能必须且只能指定 1 个目标。',
        targets: [],
      }
    }

    if (resolvedTargets[0].role === caster.role) {
      return {
        ok: false,
        reason: '目标必须为敌方。',
        targets: [],
      }
    }

    return {
      ok: true,
      targets: resolvedTargets,
    }
  }

  if (targetType === 'singleAlly') {
    if (resolvedTargets.length !== 1) {
      return {
        ok: false,
        reason: 'singleAlly 技能必须且只能指定 1 个目标。',
        targets: [],
      }
    }

    if (resolvedTargets[0].role !== caster.role) {
      return {
        ok: false,
        reason: '目标必须为己方。',
        targets: [],
      }
    }

    return {
      ok: true,
      targets: resolvedTargets,
    }
  }

  if (targetType === 'allEnemies') {
    const targets = resolveAvailableTargetsByType(participants, caster, targetType)

    if (targets.length === 0) {
      return {
        ok: false,
        reason: '没有可用敌方目标。',
        targets: [],
      }
    }

    return {
      ok: true,
      targets,
    }
  }

  if (targetType === 'allAllies') {
    const targets = resolveAvailableTargetsByType(participants, caster, targetType)

    if (targets.length === 0) {
      return {
        ok: false,
        reason: '没有可用己方目标。',
        targets: [],
      }
    }

    return {
      ok: true,
      targets,
    }
  }

  return {
    ok: false,
    reason: '未知目标类型。',
    targets: [],
  }
}

export function calculateEffectiveDistance(caster: Character, target: Character): number {
  const rawDistance = Math.abs(caster.position - target.position)
  return Math.max(0, rawDistance - caster.computedStats.reach)
}

export function validateSkillRange(caster: Character, skill: Skill, targets: Character[]): CommandValidationFailure | null {
  if (targets.length === 0 || skill.targetType === 'self' || skill.targetType === 'none') {
    return null
  }

  for (const target of targets) {
    const rawDistance = Math.abs(caster.position - target.position)

    if (rawDistance < skill.minRange) {
      return {
        code: 'range_invalid',
        reason: `目标 ${target.name} 距离过近（实际距离 ${rawDistance.toFixed(0)}，技能最小距离 ${skill.minRange}）。`,
      }
    }

    const effectiveDistance = calculateEffectiveDistance(caster, target)

    if (effectiveDistance > skill.maxRange) {
      return {
        code: 'range_invalid',
        reason: `目标 ${target.name} 距离过远（有效距离 ${effectiveDistance.toFixed(0)}，技能最大距离 ${skill.maxRange}）。`,
      }
    }
  }

  return null
}
