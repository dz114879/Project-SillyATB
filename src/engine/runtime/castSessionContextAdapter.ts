import type {
  CastSessionRuntimeRecord,
  SkillEffectResult,
} from '../../domain/battle/types'
import type { CreateCastSessionPayload } from '../events/types'
import type { CastSessionRuntime } from './castSessionRuntime'

export interface CastSessionContextAdapter {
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
}

interface CreateCastSessionContextAdapterOptions {
  getCastSessionRuntime: () => CastSessionRuntime | null
}

export function createCastSessionContextAdapter(options: CreateCastSessionContextAdapterOptions): CastSessionContextAdapter {
  const getCastSessionRuntime = () => options.getCastSessionRuntime()

  return {
    createCastSession(payload) {
      const runtime = getCastSessionRuntime()

      if (!runtime) {
        throw new Error('castSessionRuntime not initialized')
      }

      return runtime.createCastSession(payload)
    },
    getCastSession(castSessionId) {
      return getCastSessionRuntime()?.getCastSession(castSessionId) ?? null
    },
    getCastSessionByCaster(casterId) {
      return getCastSessionRuntime()?.getCastSessionByCaster(casterId) ?? null
    },
    appendCastSessionEffectResult(castSessionId, result) {
      return getCastSessionRuntime()?.appendCastSessionEffectResult(castSessionId, result) ?? null
    },
    advanceCastSessionStep(castSessionId) {
      return getCastSessionRuntime()?.advanceCastSessionStep(castSessionId) ?? null
    },
    markCastSessionWaiting(castSessionId, waitingEffectId, waitingTargetIds) {
      return getCastSessionRuntime()?.markCastSessionWaiting(castSessionId, waitingEffectId, waitingTargetIds) ?? null
    },
    markCastSessionTargetResolved(castSessionId, waitingEffectId, targetId) {
      return getCastSessionRuntime()?.markCastSessionTargetResolved(castSessionId, waitingEffectId, targetId) ?? null
    },
    completeCastSession(castSessionId) {
      return getCastSessionRuntime()?.completeCastSession(castSessionId) ?? null
    },
    cancelCastSession(castSessionId, reason) {
      return getCastSessionRuntime()?.cancelCastSession(castSessionId, reason) ?? null
    },
    cancelCastSessionsByCaster(casterId, reason) {
      return getCastSessionRuntime()?.cancelCastSessionsByCaster(casterId, reason) ?? []
    },
  }
}
