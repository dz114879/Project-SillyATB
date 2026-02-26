<script setup lang="ts">
import { computed } from 'vue'

import type { BattleLogEntry } from '@/domain/battle/types'

import { useI18n } from '../useI18n'

const props = withDefaults(defineProps<{
  logs: BattleLogEntry[]
  limit?: number
}>(), {
  limit: 12,
})

const { t } = useI18n()

const recentLogs = computed(() => {
  if (props.logs.length <= props.limit) {
    return props.logs
  }

  return props.logs.slice(props.logs.length - props.limit)
})
</script>

<template>
  <section class="battle-log">
    <h3>{{ t('logs.title', { count: limit }) }}</h3>

    <ul v-if="recentLogs.length > 0" class="battle-log__list">
      <li v-for="(entry, index) in recentLogs" :key="`${entry.tick}-${entry.message}-${index}`">
        <slot name="item" :entry="entry">
          [T{{ entry.tick }}] {{ entry.message }}
        </slot>
      </li>
    </ul>

    <p v-else class="battle-log__empty">{{ t('logs.empty') }}</p>
  </section>
</template>

<style scoped>
.battle-log {
  padding: 8px 9px;
  border: 1px solid var(--atb-border-color);
  border-radius: 12px;
  background: var(--atb-panel-bg);
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.battle-log h3 {
  margin: 0 0 5px;
  font-size: 11px;
  line-height: 1.3;
}

.battle-log__list {
  margin: 0;
  padding-left: 14px;
  max-height: none;
  overflow: auto;
  display: grid;
  min-height: 0;
  align-content: start;
  gap: 1px;
  font-size: 11px;
  line-height: 1.35;
}

.battle-log__empty {
  margin: 0;
  font-size: 11px;
  color: var(--atb-text-muted);
}
</style>
