import type {
  CastSessionRuntimeRecord,
  Character,
  Skill,
} from '../../../../domain/battle/types'
import { finalizeCastSession } from '../../skillEffects/castFinalize'
import type {
  BattleEventHandler,
  BattleEventHandlerContext,
} from '../../types'
import {
  parseSkillEffectStepPayload,
  resolveSkillByCastMode,
} from './shared'

export interface SkillEffectStepGuardPayload {
  castSessionId: string
  stepIndex: number
}

export interface SkillEffectStepGuardSuccess {
  ok: true
  payload: SkillEffectStepGuardPayload
  session: CastSessionRuntimeRecord
  caster: Character
  skill: Skill
}

export interface SkillEffectStepGuardFailure {
  ok: false
  result: ReturnType<BattleEventHandler>
}

export type SkillEffectStepGuardResult = SkillEffectStepGuardSuccess | SkillEffectStepGuardFailure

export function runSkillEffectStepGuards(
  event: Parameters<BattleEventHandler>[0],
  context: BattleEventHandlerContext,
): SkillEffectStepGuardResult {
  const stepPayload = parseSkillEffectStepPayload(event.payload)

  if (!stepPayload) {
    context.appendSystemLog(`处理事件 SkillEffectStep 失败：事件 ${event.id} 缺少 castSessionId/stepIndex。`)

    return {
      ok: false,
      result: {
        metadata: {
          error: 'invalid_step_payload',
        },
      },
    }
  }

  const session = context.getCastSession(stepPayload.castSessionId)

  if (!session) {
    return {
      ok: false,
      result: {
        metadata: {
          skipped: 'session_not_found',
        },
      },
    }
  }

  if (session.status === 'cancelled' || session.status === 'completed') {
    return {
      ok: false,
      result: {
        metadata: {
          skipped: `session_${session.status}`,
        },
      },
    }
  }

  if (session.status === 'waiting') {
    return {
      ok: false,
      result: {
        metadata: {
          skipped: 'session_waiting',
        },
      },
    }
  }

  if (stepPayload.stepIndex !== session.stepIndex) {
    return {
      ok: false,
      result: {
        metadata: {
          skipped: 'stale_step',
          expectedStepIndex: session.stepIndex,
          receivedStepIndex: stepPayload.stepIndex,
        },
      },
    }
  }

  if (session.stepIndex >= session.totalStepCount) {
    finalizeCastSession(event, context, session.id)

    return {
      ok: false,
      result: {
        metadata: {
          completed: true,
        },
      },
    }
  }

  const caster = context.getParticipantById(session.casterId)

  if (!caster || caster.isDefeated) {
    context.cancelCastSession(session.id, 'caster_not_available')

    return {
      ok: false,
      result: {
        metadata: {
          cancelled: 'caster_not_available',
        },
      },
    }
  }

  const skill = resolveSkillByCastMode(caster, session.skillId, session.castMode)

  if (!skill) {
    context.cancelCastSession(session.id, 'skill_not_found')

    return {
      ok: false,
      result: {
        metadata: {
          cancelled: 'skill_not_found',
        },
      },
    }
  }

  if (session.castMode === 'normal' && (!caster.currentCommand || caster.currentCommand.skillId !== skill.id)) {
    context.cancelCastSession(session.id, 'command_not_active')

    return {
      ok: false,
      result: {
        metadata: {
          cancelled: 'command_not_active',
        },
      },
    }
  }

  return {
    ok: true,
    payload: stepPayload,
    session,
    caster,
    skill,
  }
}
