import type {
  SkillEffect,
  SkillEffectResult,
  SkillEffectResultError,
} from '../../../domain/battle/types'
import { createEffectResultError } from './resultFactory'

interface ResolveRefResult {
  ok: boolean
  value?: unknown
  error?: SkillEffectResultError
}

export function resolveResultRefValue(
  sourceResults: Record<string, SkillEffectResult>,
  effectId: string,
  path?: string,
): ResolveRefResult {
  const sourceResult = sourceResults[effectId]

  if (!sourceResult) {
    return {
      ok: false,
      error: createEffectResultError('result_ref_not_found', `未找到 effectId=${effectId} 的结果引用。`),
    }
  }

  if (!path || path.trim().length === 0) {
    return {
      ok: true,
      value: sourceResult,
    }
  }

  const segments = path
    .split('.')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)

  let cursor: unknown = sourceResult

  for (const segment of segments) {
    if (Array.isArray(cursor)) {
      const index = Number.parseInt(segment, 10)

      if (!Number.isInteger(index) || index < 0 || index >= cursor.length) {
        return {
          ok: false,
          error: createEffectResultError('result_ref_path_invalid', `引用路径 ${path} 在数组节点无效。`),
        }
      }

      cursor = cursor[index]
      continue
    }

    if (typeof cursor !== 'object' || cursor === null || !(segment in cursor)) {
      return {
        ok: false,
        error: createEffectResultError('result_ref_path_invalid', `引用路径 ${path} 无效，缺少字段 ${segment}。`),
      }
    }

    cursor = (cursor as Record<string, unknown>)[segment]
  }

  return {
    ok: true,
    value: cursor,
  }
}

export function resolveEffectRuntimePayload(
  effect: SkillEffect,
  sessionResults: Record<string, SkillEffectResult>,
): { payload: Record<string, unknown>; error?: SkillEffectResultError } {
  const payload: Record<string, unknown> = {
    ...(effect.payload ?? {}),
  }

  if (!effect.resultRefs) {
    return { payload }
  }

  for (const [key, ref] of Object.entries(effect.resultRefs)) {
    const resolvedRef = resolveResultRefValue(sessionResults, ref.effectId, ref.path)

    if (!resolvedRef.ok) {
      return {
        payload,
        error: resolvedRef.error,
      }
    }

    payload[key] = resolvedRef.value
  }

  return {
    payload,
  }
}

export function readNumberPayload(payload: Record<string, unknown>, key: string, fallback: number): number {
  const value = payload[key]

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  return value
}
