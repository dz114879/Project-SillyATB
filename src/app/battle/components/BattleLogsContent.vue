<script setup lang="ts">
import type { BattleLogEntry } from '@/domain/battle/types'

import { useI18n } from '../useI18n'

defineProps<{
  logs: BattleLogEntry[]
  limit: number
}>()

const { t } = useI18n()
</script>

<template>
  <div class="battle-logs-content">
    <p class="battle-logs-content__note">{{ t('logs.modalHint', { count: limit }) }}</p>

    <ul v-if="logs.length > 0" class="battle-logs-content__list">
      <li v-for="(entry, index) in logs" :key="`${entry.tick}-${entry.message}-${index}`">
        [T{{ entry.tick }}] {{ entry.message }}
      </li>
    </ul>

    <p v-else class="battle-logs-content__empty">{{ t('logs.empty') }}</p>
  </div>
</template>

<style scoped>
.battle-logs-content {
  min-height: 0;
  display: grid;
  gap: 10px;
  grid-template-rows: auto minmax(0, 1fr);
}

.battle-logs-content__note,
.battle-logs-content__empty {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-logs-content__list {
  margin: 0;
  padding-left: 18px;
  overflow: auto;
  max-height: 56vh;
  display: grid;
  gap: 4px;
  font-size: 12px;
  line-height: 1.4;
}
</style>
