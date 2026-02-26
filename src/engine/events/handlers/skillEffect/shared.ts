import type {
  Character,
  CastMode,
  SkillEffect,
} from '../../../../domain/battle/types'
import { getSkillById } from '../../../../data/registry'
import type { BattleEventHandlerContext } from '../../types'

export interface SkillEffectStepPayload {
  castSessionId: string
  stepIndex: number
}

export function parseSkillEffectStepPayload(payload: Record<string, unknown> | undefined): SkillEffectStepPayload | null {
  const castSessionId = typeof payload?.castSessionId === 'string' ? payload.castSessionId : null
  const stepIndex = typeof payload?.stepIndex === 'number' && Number.isFinite(payload.stepIndex)
    ? Math.max(0, Math.floor(payload.stepIndex))
    : null

  if (!castSessionId || stepIndex === null) {
    return null
  }

  return {
    castSessionId,
    stepIndex,
  }
}

export function startWaitingEffect(
  context: BattleEventHandlerContext,
  castSessionId: string,
  effect: SkillEffect,
  waitingTargetIds: number[],
): void {
  context.markCastSessionWaiting(castSessionId, effect.id, waitingTargetIds)
  context.appendCastSessionEffectResult(castSessionId, {
    stage: 'accepted',
    effectId: effect.id,
    type: effect.type,
    success: true,
    data: {
      perTarget: [],
    },
  })
}

export function parseCastMode(payload: Record<string, unknown> | undefined): CastMode {
  return payload?.castMode === 'entryPassive' ? 'entryPassive' : 'normal'
}

export function resolveSkillByCastMode(caster: Character, skillId: string, castMode: CastMode) {
  const learnedSkill = caster.skillList.find((item) => item.id === skillId)

  if (learnedSkill) {
    return learnedSkill
  }

  if (castMode === 'entryPassive') {
    return getSkillById(skillId)
  }

  return null
}
