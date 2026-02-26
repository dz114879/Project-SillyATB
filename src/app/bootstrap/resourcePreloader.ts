import type {
  BootstrapResourceItem,
  BootstrapResourceKind,
  BootstrapTaskMetrics,
  PreloadResourceGroupResult,
} from './types'

interface PreloadResourceGroupOptions {
  timeoutMs?: number
}

type ResourceLoadStatus = 'success' | 'error' | 'timeout'

interface ResourceLoadResult {
  url: string
  isRemote: boolean
  status: ResourceLoadStatus
  durationMs: number
}

const DEFAULT_RESOURCE_TIMEOUT_MS = 10_000

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }

  return Date.now()
}

function createTaskMetrics(resources: BootstrapResourceItem[]): BootstrapTaskMetrics {
  return {
    totalCount: resources.length,
    successCount: 0,
    failureCount: 0,
    warningCount: 0,
    timeoutCount: 0,
    remoteCount: resources.filter((resource) => resource.isRemote).length,
  }
}

function formatDurationMs(startMs: number): number {
  return Math.max(0, Math.round(nowMs() - startMs))
}

function preloadImageResource(resource: BootstrapResourceItem, timeoutMs: number): Promise<ResourceLoadResult> {
  const startedAt = nowMs()

  return new Promise((resolve) => {
    const image = new Image()
    let settled = false

    const settle = (status: ResourceLoadStatus) => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timeoutHandle)
      image.onload = null
      image.onerror = null

      resolve({
        url: resource.url,
        isRemote: resource.isRemote,
        status,
        durationMs: formatDurationMs(startedAt),
      })
    }

    const timeoutHandle = setTimeout(() => {
      settle('timeout')
    }, timeoutMs)

    image.onload = () => {
      settle('success')
    }

    image.onerror = () => {
      settle('error')
    }

    image.src = resource.url
  })
}

function preloadAudioResource(resource: BootstrapResourceItem, timeoutMs: number): Promise<ResourceLoadResult> {
  const startedAt = nowMs()

  return new Promise((resolve) => {
    const audio = new Audio()
    let settled = false

    const handleSuccess = () => {
      settle('success')
    }

    const handleError = () => {
      settle('error')
    }

    const cleanup = () => {
      clearTimeout(timeoutHandle)
      audio.removeEventListener('canplaythrough', handleSuccess)
      audio.removeEventListener('canplay', handleSuccess)
      audio.removeEventListener('error', handleError)

      try {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      }
      catch {
        // ignore cleanup errors
      }
    }

    const settle = (status: ResourceLoadStatus) => {
      if (settled) {
        return
      }

      settled = true
      cleanup()

      resolve({
        url: resource.url,
        isRemote: resource.isRemote,
        status,
        durationMs: formatDurationMs(startedAt),
      })
    }

    const timeoutHandle = setTimeout(() => {
      settle('timeout')
    }, timeoutMs)

    audio.preload = 'auto'
    audio.addEventListener('canplaythrough', handleSuccess)
    audio.addEventListener('canplay', handleSuccess)
    audio.addEventListener('error', handleError)
    audio.src = resource.url

    try {
      audio.load()
    }
    catch {
      settle('error')
    }
  })
}

function buildTaskDetail(problematicResults: ResourceLoadResult[]): string | undefined {
  if (problematicResults.length === 0) {
    return undefined
  }

  const preview = problematicResults
    .slice(0, 3)
    .map((item) => `${item.status}:${item.url}`)
    .join(' | ')

  if (problematicResults.length <= 3) {
    return preview
  }

  return `${preview} ...(+${problematicResults.length - 3})`
}

export async function preloadResourceGroup(
  kind: Exclude<BootstrapResourceKind, 'placeholder'>,
  resources: BootstrapResourceItem[],
  options: PreloadResourceGroupOptions = {},
): Promise<PreloadResourceGroupResult> {
  const startedAt = nowMs()
  const timeoutMs = options.timeoutMs ?? DEFAULT_RESOURCE_TIMEOUT_MS
  const metrics = createTaskMetrics(resources)

  if (resources.length === 0) {
    return {
      status: 'success',
      durationMs: formatDurationMs(startedAt),
      metrics,
    }
  }

  if (typeof window === 'undefined') {
    metrics.successCount = resources.length

    return {
      status: 'success',
      durationMs: formatDurationMs(startedAt),
      metrics,
      detail: 'bootstrap skipped (non-browser environment)',
    }
  }

  const loader = kind === 'audio'
    ? preloadAudioResource
    : preloadImageResource

  const results = await Promise.all(resources.map((resource) => loader(resource, timeoutMs)))

  const timedOutResults = results.filter((result) => result.status === 'timeout')
  const failedResults = results.filter((result) => result.status === 'error')
  const remoteFailedResults = failedResults.filter((result) => result.isRemote)
  const localFailedResults = failedResults.filter((result) => !result.isRemote)

  metrics.successCount = results.filter((result) => result.status === 'success').length
  metrics.failureCount = failedResults.length
  metrics.timeoutCount = timedOutResults.length
  metrics.warningCount = timedOutResults.length + remoteFailedResults.length

  const warningParts: string[] = []

  if (timedOutResults.length > 0) {
    warningParts.push(`timeout=${timedOutResults.length}`)
  }

  if (remoteFailedResults.length > 0) {
    warningParts.push(`remoteFailed=${remoteFailedResults.length}`)
  }

  const warning = warningParts.length > 0 ? warningParts.join(', ') : undefined
  const detail = buildTaskDetail([...localFailedResults, ...remoteFailedResults, ...timedOutResults])

  const status = localFailedResults.length > 0
    ? 'error'
    : warning
      ? 'warning'
      : 'success'

  return {
    status,
    durationMs: formatDurationMs(startedAt),
    warning,
    detail,
    metrics,
  }
}

export { DEFAULT_RESOURCE_TIMEOUT_MS }
