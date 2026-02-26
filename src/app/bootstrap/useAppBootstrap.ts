import {
  computed,
  ref,
} from 'vue'

import { buildBootstrapTaskCatalog } from './resourceCatalog'
import {
  DEFAULT_RESOURCE_TIMEOUT_MS,
  preloadResourceGroup,
} from './resourcePreloader'
import type {
  BootstrapTaskDefinition,
  BootstrapTaskMetrics,
  BootstrapTaskState,
} from './types'

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }

  return Date.now()
}

function createInitialTaskMetrics(task: BootstrapTaskDefinition): BootstrapTaskMetrics {
  return {
    totalCount: task.resources.length,
    successCount: 0,
    failureCount: 0,
    warningCount: 0,
    timeoutCount: 0,
    remoteCount: task.resources.filter((item) => item.isRemote).length,
  }
}

function createInitialTaskState(task: BootstrapTaskDefinition): BootstrapTaskState {
  return {
    ...task,
    status: 'pending',
    durationMs: 0,
    metrics: createInitialTaskMetrics(task),
  }
}

export function useAppBootstrap() {
  const taskCatalog = buildBootstrapTaskCatalog()

  const tasks = ref<BootstrapTaskState[]>(taskCatalog.map((task) => createInitialTaskState(task)))
  const totalDurationMs = ref(0)
  const isFinished = ref(false)
  const hasStarted = ref(false)
  const hasBlockingError = ref(false)

  const isReady = computed(() => isFinished.value && !hasBlockingError.value)

  function patchTask(taskId: string, patch: Partial<BootstrapTaskState>): void {
    tasks.value = tasks.value.map((task) => {
      if (task.id !== taskId) {
        return task
      }

      return {
        ...task,
        ...patch,
      }
    })
  }

  async function runBootstrap(): Promise<void> {
    if (hasStarted.value) {
      return
    }

    hasStarted.value = true

    const startedAt = nowMs()

    for (const task of taskCatalog) {
      patchTask(task.id, {
        status: 'running',
        warning: undefined,
        detail: undefined,
      })

      if (task.kind === 'placeholder') {
        patchTask(task.id, {
          status: 'success',
          durationMs: 0,
          metrics: createInitialTaskMetrics(task),
        })

        continue
      }

      const result = await preloadResourceGroup(task.kind, task.resources, {
        timeoutMs: DEFAULT_RESOURCE_TIMEOUT_MS,
      })

      patchTask(task.id, {
        status: result.status,
        durationMs: result.durationMs,
        warning: result.warning,
        detail: result.detail,
        metrics: result.metrics,
      })

      if (result.status === 'warning' && import.meta.env.DEV) {
        console.warn(`[bootstrap] task ${task.id} finished with warning:`, {
          warning: result.warning,
          detail: result.detail,
          metrics: result.metrics,
        })
      }

      if (result.status === 'error') {
        hasBlockingError.value = true

        if (import.meta.env.DEV) {
          console.error(`[bootstrap] task ${task.id} failed:`, {
            warning: result.warning,
            detail: result.detail,
            metrics: result.metrics,
          })
        }
      }
    }

    totalDurationMs.value = Math.max(0, Math.round(nowMs() - startedAt))
    isFinished.value = true
  }

  void runBootstrap()

  return {
    isReady,
    isFinished,
    hasBlockingError,
    tasks,
    totalDurationMs,
  }
}
