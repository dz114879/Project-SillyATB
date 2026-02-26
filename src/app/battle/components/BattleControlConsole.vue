<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'

import type {
  BattleControlAction,
  BattleControlItem,
  BattleDebugToolAction,
  BattleDebugToolItem,
} from '../configs/battleUi.config'
import { useI18n } from '../useI18n'

defineProps<{
  items: BattleControlItem[]
  debugTools: BattleDebugToolItem[]
  resolveLabel: (item: BattleControlItem) => string
  isDisabled: (item: BattleControlItem) => boolean
  isDebugToolDisabled: (item: BattleDebugToolItem) => boolean
}>()

const emit = defineEmits<{
  (event: 'action', action: BattleControlAction): void
  (event: 'debug-action', action: BattleDebugToolAction): void
}>()

const { t } = useI18n()

function resolveDebugToolLabel(item: BattleDebugToolItem): string {
  return t(item.labelKey)
}
</script>

<template>
  <section class="battle-control-console">
    <header class="battle-control-console__header">
      <h3>{{ t('controls.panelTitle') }}</h3>
    </header>

    <div class="battle-control-console__grid">
      <UiButton
        v-for="item in items"
        :key="item.id"
        :disabled="isDisabled(item)"
        variant="secondary"
        size="sm"
        block
        @click="emit('action', item.action)"
      >
        {{ resolveLabel(item) }}
      </UiButton>
    </div>

    <section v-if="debugTools.length > 0" class="battle-control-console__debug-tools">
      <div class="battle-control-console__divider" />
      <header class="battle-control-console__debug-tools-header">
        <h4>{{ t('controls.debugToolsTitle') }}</h4>
      </header>

      <div class="battle-control-console__debug-tools-row">
        <UiButton
          v-for="tool in debugTools"
          :key="tool.id"
          :disabled="isDebugToolDisabled(tool)"
          :title="resolveDebugToolLabel(tool)"
          :aria-label="resolveDebugToolLabel(tool)"
          variant="ghost"
          size="sm"
          @click="emit('debug-action', tool.action)"
        >{{ tool.emoji }}</UiButton>
      </div>
    </section>
  </section>
</template>

<style scoped>
.battle-control-console {
  padding: 12px;
  border: 1px solid var(--atb-border-color);
  border-radius: 12px;
  background: var(--atb-panel-bg);
}

.battle-control-console__header h3 {
  margin: 0;
  font-size: 13px;
}

.battle-control-console__grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

@media (max-width: 1200px) {
  .battle-control-console__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.battle-control-console__debug-tools {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.battle-control-console__divider {
  height: 1px;
  background: var(--atb-border-color);
}

.battle-control-console__debug-tools-header h4 {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-control-console__debug-tools-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.battle-control-console__debug-tools-row :deep(.ui-button) {
  min-width: 34px;
  min-height: 34px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  line-height: 1;
}

.battle-control-console__debug-tools-row :deep(.ui-button:disabled) {
  opacity: 0.35;
}
</style>
