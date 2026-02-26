import { matchTagsByRule } from '../../../../domain/battle/tagMatch'
import type {
  Character,
  StatusEffect,
} from '../../../../domain/battle/types'
import { createHiddenStatusLogMeta } from '../../../logMeta'
import { getStatusEffectStackCount } from '../../../systems/statusSystem'
import { finalizeCastSession } from '../../skillEffects/castFinalize'
import type { BattleEventHandler } from '../../types'
import { parseCastMode, resolveSkillByCastMode } from './shared'

interface CastRepeatResolution {
  count: number
  triggerStatuses: StatusEffect[]
}

function resolveCastRepeatCount(caster: Character, skillTags: string[]): CastRepeatResolution {
  let totalExtraCasts = 0
  const triggerStatuses: StatusEffect[] = []

  for (const statusEffect of caster.statusEffects) {
    const onCastTrigger = statusEffect.triggers?.onCast

    if (!onCastTrigger || onCastTrigger.type !== 'repeatSkill') {
      continue
    }

    if (onCastTrigger.onlySkillTags && !matchTagsByRule(skillTags, onCastTrigger.onlySkillTags)) {
      continue
    }

    if (typeof onCastTrigger.extraCasts !== 'number' || !Number.isFinite(onCastTrigger.extraCasts)) {
      continue
    }

    const extraCasts = Math.max(0, Math.floor(onCastTrigger.extraCasts))

    if (extraCasts === 0) {
      continue
    }

    const stackCount = Math.max(0, getStatusEffectStackCount(statusEffect))

    if (stackCount <= 0) {
      continue
    }

    totalExtraCasts += extraCasts * stackCount
    triggerStatuses.push(statusEffect)
  }

  return {
    count: 1 + totalExtraCasts,
    triggerStatuses,
  }
}

export const handleSkillEffectApplyEvent: BattleEventHandler = (event, context) => {
  if (!event.skillId) {
    context.appendSystemLog(`处理事件 SkillEffectApply 失败：事件 ${event.id} 缺少 skillId。`)
    return {}
  }

  const caster = context.getParticipantById(event.actorId)

  if (!caster || caster.isDefeated) {
    return {
      metadata: {
        skipped: 'caster_not_available',
      },
    }
  }

  const castMode = parseCastMode(event.payload)
  const skill = resolveSkillByCastMode(caster, event.skillId, castMode)

  if (!skill) {
    const notFoundReason = castMode === 'entryPassive'
      ? `${caster.name} 未学习技能 ${event.skillId}，且全局技能库不存在该技能。`
      : `${caster.name} 未学习技能 ${event.skillId}。`
    context.appendSystemLog(`处理事件 SkillEffectApply 失败：${notFoundReason}`)

    return {
      metadata: {
        error: 'skill_not_found',
        castMode,
      },
    }
  }

  const currentCommand = caster.currentCommand

  if (castMode === 'normal' && (!currentCommand || currentCommand.skillId !== skill.id)) {
    context.appendSystemLog(`${caster.name} 的 ${skill.name} 已取消，效果不生效。`)

    return {
      metadata: {
        cancelled: true,
      },
    }
  }

  if (caster.castSessionId) {
    const existingSession = context.getCastSession(caster.castSessionId)

    if (castMode === 'entryPassive' && existingSession && (existingSession.status === 'active' || existingSession.status === 'waiting')) {
      context.enqueueEvent(event)

      return {
        metadata: {
          deferred: 'cast_session_busy',
          castMode,
          existingCastSessionId: existingSession.id,
        },
      }
    }

    if (existingSession && existingSession.skillId === skill.id && (existingSession.status === 'active' || existingSession.status === 'waiting')) {
      return {
        metadata: {
          resumed: true,
          castSessionId: existingSession.id,
        },
      }
    }
  }

  const actionStatusSnapshot = caster.statusEffects
    .filter((statusEffect) => statusEffect.durationType === 'action')
    .map((statusEffect) => statusEffect.id)

  const castRepeatResolution = resolveCastRepeatCount(caster, skill.tags)
  const castRepeatCount = castRepeatResolution.count

  if (castRepeatCount > 1) {
    context.appendSystemLog(
      `${caster.name} 受状态影响，本次 ${skill.name} 将额外施放 ${castRepeatCount - 1} 次（共 ${castRepeatCount} 轮）。`,
      createHiddenStatusLogMeta(...castRepeatResolution.triggerStatuses),
    )
  }

  const totalStepCount = skill.effects.length * castRepeatCount
  const castSession = context.createCastSession({
    casterId: caster.id,
    skillId: skill.id,
    targetIds: [...event.targetIds],
    totalStepCount,
    actionStatusSnapshot,
    waitPolicy: 'resolved',
    castMode,
  })

  if (totalStepCount <= 0) {
    finalizeCastSession(event, context, castSession.id)
    return {
      metadata: {
        castSessionId: castSession.id,
        skillResolved: skill.id,
        castMode,
      },
    }
  }

  context.enqueueEvent(
    context.createEvent('SkillEffectStep', caster.id, [...event.targetIds], skill.id, {
      castSessionId: castSession.id,
      stepIndex: 0,
    }),
  )

  return {
    metadata: {
      castSessionId: castSession.id,
      totalStepCount,
      skillResolved: skill.id,
      castMode,
    },
  }
}
