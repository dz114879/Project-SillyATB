import type {
  CastSessionRuntimeRecord,
  Character,
  SkillEffectResult,
} from '../../domain/battle/types'
import type { CreateCastSessionPayload } from '../events/types'

interface CreateCastSessionRuntimeOptions {
  getCurrentTick: () => number
  getParticipantById: (participantId: number) => Character | null
}

export interface CastSessionRuntime {
  createCastSession: (payload: CreateCastSessionPayload) => CastSessionRuntimeRecord
  getCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  getCastSessionByCaster: (casterId: number) => CastSessionRuntimeRecord | null
  appendCastSessionEffectResult: (castSessionId: string, result: SkillEffectResult) => CastSessionRuntimeRecord | null
  advanceCastSessionStep: (castSessionId: string) => CastSessionRuntimeRecord | null
  markCastSessionWaiting: (
    castSessionId: string,
    waitingEffectId: string,
    waitingTargetIds: number[],
  ) => CastSessionRuntimeRecord | null
  markCastSessionTargetResolved: (
    castSessionId: string,
    waitingEffectId: string,
    targetId: number,
  ) => CastSessionRuntimeRecord | null
  completeCastSession: (castSessionId: string) => CastSessionRuntimeRecord | null
  cancelCastSession: (castSessionId: string, reason: string) => CastSessionRuntimeRecord | null
  cancelCastSessionsByCaster: (casterId: number, reason: string) => string[]
  reset: () => void
}

function assignCasterSessionId(getParticipantById: CreateCastSessionRuntimeOptions['getParticipantById'], casterId: number, castSessionId: string | null): void {
  const caster = getParticipantById(casterId)

  if (!caster) {
    return
  }

  caster.castSessionId = castSessionId
}

export function createCastSessionRuntime(options: CreateCastSessionRuntimeOptions): CastSessionRuntime {
  const sessionMap = new Map<string, CastSessionRuntimeRecord>()
  const casterToSessionIdMap = new Map<number, string>()

  let sessionSequence = 0

  const touchSession = (session: CastSessionRuntimeRecord): void => {
    session.updatedAtTick = options.getCurrentTick()
  }

  const reset = () => {
    for (const session of sessionMap.values()) {
      const caster = options.getParticipantById(session.casterId)

      if (caster?.castSessionId === session.id) {
        caster.castSessionId = null
      }
    }

    sessionMap.clear()
    casterToSessionIdMap.clear()
  }

  const removeSession = (session: CastSessionRuntimeRecord): void => {
    sessionMap.delete(session.id)

    if (casterToSessionIdMap.get(session.casterId) === session.id) {
      casterToSessionIdMap.delete(session.casterId)
    }

    const caster = options.getParticipantById(session.casterId)

    if (caster?.castSessionId === session.id) {
      caster.castSessionId = null
    }
  }

  const getCastSession = (castSessionId: string): CastSessionRuntimeRecord | null => {
    return sessionMap.get(castSessionId) ?? null
  }

  const getCastSessionByCaster = (casterId: number): CastSessionRuntimeRecord | null => {
    const castSessionId = casterToSessionIdMap.get(casterId)

    if (!castSessionId) {
      return null
    }

    return sessionMap.get(castSessionId) ?? null
  }

  return {
    createCastSession(payload) {
      const previousSession = getCastSessionByCaster(payload.casterId)

      if (previousSession) {
        previousSession.status = 'cancelled'
        removeSession(previousSession)
      }

      sessionSequence += 1

      const castSessionId = `cast_${options.getCurrentTick()}_${sessionSequence}`
      const record: CastSessionRuntimeRecord = {
        id: castSessionId,
        casterId: payload.casterId,
        skillId: payload.skillId,
        targetIds: [...payload.targetIds],
        stepIndex: 0,
        totalStepCount: payload.totalStepCount,
        status: 'active',
        waitPolicy: payload.waitPolicy ?? 'resolved',
        actionStatusSnapshot: [...payload.actionStatusSnapshot],
        resultsByEffectId: {},
        orderedResults: [],
        createdAtTick: options.getCurrentTick(),
        updatedAtTick: options.getCurrentTick(),
        castMode: payload.castMode ?? 'normal',
      }

      sessionMap.set(castSessionId, record)
      casterToSessionIdMap.set(payload.casterId, castSessionId)
      assignCasterSessionId(options.getParticipantById, payload.casterId, castSessionId)

      return record
    },
    getCastSession,
    getCastSessionByCaster,
    appendCastSessionEffectResult(castSessionId, result) {
      const session = getCastSession(castSessionId)

      if (!session || session.status === 'cancelled' || session.status === 'completed') {
        return null
      }

      session.resultsByEffectId[result.effectId] = result
      session.orderedResults.push(result)
      touchSession(session)

      return session
    },
    advanceCastSessionStep(castSessionId) {
      const session = getCastSession(castSessionId)

      if (!session || session.status === 'cancelled' || session.status === 'completed') {
        return null
      }

      session.stepIndex += 1
      session.status = 'active'
      session.waitingEffectId = undefined
      session.waitingTargetIds = undefined
      session.waitingResolvedTargetIds = undefined
      touchSession(session)

      return session
    },
    markCastSessionWaiting(castSessionId, waitingEffectId, waitingTargetIds) {
      const session = getCastSession(castSessionId)

      if (!session || session.status === 'cancelled' || session.status === 'completed') {
        return null
      }

      session.status = 'waiting'
      session.waitingEffectId = waitingEffectId
      session.waitingTargetIds = [...waitingTargetIds]
      session.waitingResolvedTargetIds = []
      touchSession(session)

      return session
    },
    markCastSessionTargetResolved(castSessionId, waitingEffectId, targetId) {
      const session = getCastSession(castSessionId)

      if (!session || session.status !== 'waiting' || session.waitingEffectId !== waitingEffectId) {
        return null
      }

      const waitingTargetIds = session.waitingTargetIds ?? []

      if (!waitingTargetIds.includes(targetId)) {
        return session
      }

      const resolvedTargetIds = session.waitingResolvedTargetIds ?? []

      if (!resolvedTargetIds.includes(targetId)) {
        resolvedTargetIds.push(targetId)
      }

      session.waitingResolvedTargetIds = resolvedTargetIds
      touchSession(session)

      return session
    },
    completeCastSession(castSessionId) {
      const session = getCastSession(castSessionId)

      if (!session) {
        return null
      }

      session.status = 'completed'
      touchSession(session)
      removeSession(session)

      return session
    },
    cancelCastSession(castSessionId, reason) {
      const session = getCastSession(castSessionId)

      if (!session) {
        return null
      }

      session.status = 'cancelled'
      touchSession(session)
      removeSession(session)

      void reason

      return session
    },
    cancelCastSessionsByCaster(casterId, reason) {
      const targetSessions = [...sessionMap.values()].filter((session) => session.casterId === casterId)

      if (targetSessions.length === 0) {
        assignCasterSessionId(options.getParticipantById, casterId, null)
        return []
      }

      for (const session of targetSessions) {
        session.status = 'cancelled'
        touchSession(session)
        removeSession(session)
      }

      void reason

      return targetSessions.map((session) => session.id)
    },
    reset,
  }
}
