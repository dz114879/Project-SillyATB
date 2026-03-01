import type { Command } from '../../../domain/battle/types'
import { parseCommandSource, parseIssuedAtTick } from '../../systems/commandBuffer'
import { applySkillCost } from '../../systems/commandSystem'
import type { BattleEventHandler } from '../types'

export const handleSkillCastStartEvent: BattleEventHandler = (event, context) => {
  if (!event.skillId) {
    context.appendSystemLog(`处理事件 SkillCastStart 失败：事件 ${event.id} 缺少 skillId。`)
    return {}
  }

  const caster = context.getParticipantById(event.actorId)

  if (!caster) {
    context.appendSystemLog(`处理事件 SkillCastStart 失败：未找到施法者=${event.actorId}`)
    return {}
  }

  if (caster.isDefeated) {
    return {
      metadata: {
        skipped: 'caster_defeated',
      },
    }
  }

  if (caster.isMoving) {
    context.deferSkillCastStartEvent(event, caster.name, event.skillId, '施法者正在移动。', 'moving')

    return {
      metadata: {
        deferred: 'moving',
      },
    }
  }

  const command: Command = {
    casterId: event.actorId,
    skillId: event.skillId,
    targetIds: event.targetIds,
    issuedAtTick: parseIssuedAtTick(event.payload?.issuedAtTick, context.currentTick),
    source: parseCommandSource(event.payload?.source),
  }

  const validation = context.validateCommand({
    participants: context.participants,
    command,
    fieldState: context.getFieldState(),
    getSettingValue: context.getSettingValue,
  })

  if (!validation.ok) {
    context.appendSystemLog(`技能释放失败：${caster.name} -> ${command.skillId}，原因：${validation.reason ?? '未知错误'}`)
    return {
      metadata: {
        error: validation.code,
      },
    }
  }

  if (!validation.caster || !validation.skill || !validation.targets) {
    context.appendSystemLog(`技能释放失败：${caster.name} -> ${command.skillId}，原因：校验结果不完整。`)

    return {
      metadata: {
        error: 'validation_incomplete',
      },
    }
  }

  const resolvedTargetIds = validation.targets.map((target) => target.id)
  const resolvedCommand: Command = {
    ...command,
    targetIds: resolvedTargetIds,
  }

  applySkillCost(validation.caster, validation.skill)
  validation.caster.currentCommand = resolvedCommand
  validation.caster.actionGauge = 0
  validation.caster.isInterrupted = false
  validation.caster.castSessionId = null

  context.emitHook('onCastStart', event, {
    casterId: validation.caster.id,
    skillId: validation.skill.id,
    castTimeTick: validation.skill.castTimeTick,
    instant: validation.skill.castTimeTick <= 0,
  })

  if (validation.skill.castTimeTick > 0) {
    validation.caster.castGauge = 0
    validation.caster.chargeState = 'casting'
    context.appendSystemLog(`${validation.caster.name} 开始吟唱 ${validation.skill.name}（${validation.skill.castTimeTick} tick）。`)

    return {
      metadata: {
        castStarted: true,
      },
    }
  }

  context.enqueueEvent(
    context.createEvent('SkillEffectApply', validation.caster.id, resolvedTargetIds, validation.skill.id, {
      trigger: 'instant',
    }),
  )
  context.appendSystemLog(`${validation.caster.name} 立刻施放 ${validation.skill.name}。`)

  return {
    metadata: {
      castStarted: true,
      instant: true,
    },
  }
}
