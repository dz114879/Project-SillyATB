<script setup lang="ts">
import { computed } from 'vue'

import UiProgress from '@/components/ui/UiProgress.vue'
import UiButton from '@/components/ui/UiButton.vue'
import type { BootstrapTaskState } from '@/app/bootstrap/types'
import { useI18n } from '@/app/battle/useI18n'

const props = defineProps<{
  tasks: BootstrapTaskState[]
  totalDurationMs: number
  showEnterBattleButton?: boolean
}>()

const emit = defineEmits<{ (event: 'enter-battle'): void }>()

const { t } = useI18n()

const statusLabelKeyMap: Record<BootstrapTaskState['status'], string> = {
  pending: 'loading.status.pending',
  running: 'loading.status.running',
  success: 'loading.status.success',
  warning: 'loading.status.warning',
  error: 'loading.status.error',
}

const totalTaskCount = computed(() => props.tasks.length)

const completedTaskCount = computed(() => {
  return props.tasks.filter((task) => {
    return task.status === 'success' || task.status === 'warning' || task.status === 'error'
  }).length
})

const hasBlockingError = computed(() => {
  return props.tasks.some((task) => task.status === 'error')
})

const totalDurationText = computed(() => {
  return t('loading.totalDuration', {
    ms: Math.max(0, Math.round(props.totalDurationMs)),
  })
})

function formatDuration(durationMs: number): string {
  if (durationMs <= 0) {
    return t('loading.durationPending')
  }

  return t('loading.durationMs', {
    ms: Math.round(durationMs),
  })
}

function resolveTaskDetail(task: BootstrapTaskState): string {
  if (task.detailKey) {
    return t(task.detailKey)
  }

  if (task.detail) {
    return task.detail
  }

  return ''
}

function resolveTaskStatusLabel(task: BootstrapTaskState): string {
  return t(statusLabelKeyMap[task.status])
}
</script>

<template>
  <main class="app-loading-screen">
    <section class="app-loading-screen__panel">
      <header class="app-loading-screen__header">
        <h1>{{ t('loading.title') }}</h1>
      </header>

      <UiProgress
        :value="completedTaskCount"
        :max="Math.max(totalTaskCount, 1)"
        :label="t('loading.progress', { done: completedTaskCount, total: totalTaskCount })"
        :show-value="false"
      />

      <p class="app-loading-screen__total-duration">{{ totalDurationText }}</p>

      <ul class="app-loading-screen__task-list">
        <li
          v-for="task in tasks"
          :key="task.id"
          class="app-loading-screen__task-card"
          :class="`app-loading-screen__task-card--${task.status}`"
        >
          <div class="app-loading-screen__task-head">
            <h2>{{ t(task.labelKey) }}</h2>
            <span class="app-loading-screen__task-status">{{ resolveTaskStatusLabel(task) }}</span>
          </div>

          <p class="app-loading-screen__task-meta">
            {{ formatDuration(task.durationMs) }} ·
            {{ t('loading.resourceSummary', {
              total: task.metrics.totalCount,
              success: task.metrics.successCount,
              timeout: task.metrics.timeoutCount,
              failure: task.metrics.failureCount,
            }) }}
          </p>

          <p v-if="task.warning" class="app-loading-screen__task-warning">
            {{ t('loading.warningDetail', { message: task.warning }) }}
          </p>

          <p v-if="resolveTaskDetail(task)" class="app-loading-screen__task-detail">
            {{ resolveTaskDetail(task) }}
          </p>
        </li>
      </ul>

      <p v-if="hasBlockingError" class="app-loading-screen__fatal-hint">
        {{ t('loading.fatalErrorHint') }}
      </p>

      <section v-if="showEnterBattleButton" class="app-loading-screen__enter-action">
        <p class="app-loading-screen__enter-hint">
          {{ t('loading.enterBattleHint') }}
        </p>

        <UiButton variant="primary" @click="emit('enter-battle')">
          {{ t('loading.enterBattleButton') }}
        </UiButton>
      </section>
    </section>
  </main>
</template>

<style scoped>
.app-loading-screen {
  min-height: 100vh;
  padding: 24px 16px;
  display: grid;
  place-items: center;
  background: var(--atb-bg);
  color: var(--atb-text-color);
}

.app-loading-screen__panel {
  width: min(880px, 100%);
  max-height: calc(100vh - 48px);
  overflow: auto;
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--atb-border-color);
  border-radius: 12px;
  background: var(--atb-panel-bg);
}

.app-loading-screen__header h1 {
  margin: 0;
  font-size: 20px;
}

.app-loading-screen__total-duration {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.app-loading-screen__task-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.app-loading-screen__task-card {
  border: 1px solid var(--atb-border-color);
  border-radius: 10px;
  padding: 10px;
  display: grid;
  gap: 6px;
}

.app-loading-screen__task-card--running {
  border-color: var(--atb-focus-color);
}

.app-loading-screen__task-card--warning {
  border-color: #f59e0b;
}

.app-loading-screen__task-card--error {
  border-color: #ef4444;
}

.app-loading-screen__task-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.app-loading-screen__task-head h2 {
  margin: 0;
  font-size: 14px;
}

.app-loading-screen__task-status {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.app-loading-screen__task-meta,
.app-loading-screen__task-warning,
.app-loading-screen__task-detail,
.app-loading-screen__fatal-hint {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.app-loading-screen__task-warning {
  color: #b45309;
}

.app-loading-screen__fatal-hint {
  color: var(--atb-danger-text);
}

.app-loading-screen__enter-action {
  padding-top: 4px;
  display: grid;
  justify-items: center;
  gap: 8px;
}

.app-loading-screen__enter-hint {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
  text-align: center;
}
</style>
