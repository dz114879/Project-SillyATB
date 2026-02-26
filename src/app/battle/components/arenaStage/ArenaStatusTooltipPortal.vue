<script setup lang="ts">
import type {
  ComponentPublicInstance,
  CSSProperties,
} from 'vue'

import type { ArenaStatusViewModel } from '../../composables/arenaStage/useArenaStatusModels'

const props = defineProps<{
  visible: boolean
  tooltipId: string
  setTooltipElement: (element: HTMLElement | null) => void
  tooltipStyle: CSSProperties
  activeStatus: ArenaStatusViewModel | null
  shouldShowDetail: boolean
  shouldShowShiftHint: boolean
  detailToggleAriaLabel: string
}>()

const emit = defineEmits<{
  (event: 'detail-toggle'): void
}>()

function formatStatusStackMeta(status: ArenaStatusViewModel): string {
  return `x${status.stackCount}`
}

function onDetailToggleClick(): void {
  emit('detail-toggle')
}

function bindTooltipElement(element: Element | ComponentPublicInstance | null): void {
  props.setTooltipElement(element instanceof HTMLElement ? element : null)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.visible && props.activeStatus"
      :id="props.tooltipId"
      :ref="bindTooltipElement"
      class="battle-view__status-tooltip"
      :style="props.tooltipStyle"
      role="dialog"
    >
      <header class="battle-view__status-tooltip-header">
        <strong>{{ props.activeStatus.name }}</strong>
        <span>{{ props.activeStatus.durationText }}</span>
      </header>

      <p v-if="props.activeStatus.flavorDescription" class="battle-view__status-tooltip-flavor">{{ props.activeStatus.flavorDescription }}</p>
      <p class="battle-view__status-tooltip-meta">
        持续: {{ props.activeStatus.durationText }} · 层数: {{ formatStatusStackMeta(props.activeStatus) }} · 类型: {{ props.activeStatus.categoryText }}
      </p>
      <p v-if="props.shouldShowShiftHint" class="battle-view__status-tooltip-shift-hint">按[shift]显示详细信息</p>
      <p v-if="props.shouldShowDetail" class="battle-view__status-tooltip-detail">{{ props.activeStatus.detailDescription }}</p>

      <button
        type="button"
        class="battle-view__status-tooltip-toggle"
        :disabled="!props.activeStatus.hasDetailDescription"
        :aria-label="props.detailToggleAriaLabel"
        @click.stop="onDetailToggleClick"
      >
        ▼
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.battle-view__status-tooltip {
  position: fixed;
  z-index: 3200;
  width: min(380px, calc(100vw - 24px));
  padding: 12px 14px 28px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 12px;
  background: rgba(10, 14, 24, 0.94);
  color: rgba(255, 255, 255, 0.94);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);
  line-height: 1.45;
}

.battle-view__status-tooltip-header {
  margin: 0 0 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.battle-view__status-tooltip-header strong {
  font-size: 16px;
  line-height: 1.2;
}

.battle-view__status-tooltip-header span {
  font-size: 13px;
  opacity: 0.82;
}

.battle-view__status-tooltip-flavor,
.battle-view__status-tooltip-meta,
.battle-view__status-tooltip-shift-hint,
.battle-view__status-tooltip-detail {
  margin: 0;
  font-size: 14px;
}

.battle-view__status-tooltip-flavor {
  opacity: 0.96;
  line-height: 1.6;
}

.battle-view__status-tooltip-meta {
  margin-top: 6px;
  opacity: 0.8;
}

.battle-view__status-tooltip-shift-hint {
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.62);
}

.battle-view__status-tooltip-detail {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(255, 255, 255, 0.2);
  color: rgba(228, 244, 255, 0.95);
}

.battle-view__status-tooltip-toggle {
  position: absolute;
  left: 50%;
  bottom: 6px;
  transform: translateX(-50%);
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.7);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.battle-view__status-tooltip-toggle:disabled {
  opacity: 0.28;
  cursor: default;
}

@media (max-width: 900px) {
  .battle-view__status-tooltip {
    width: min(340px, calc(100vw - 18px));
    padding: 10px 12px 24px;
  }

  .battle-view__status-tooltip-flavor,
  .battle-view__status-tooltip-meta,
  .battle-view__status-tooltip-shift-hint,
  .battle-view__status-tooltip-detail {
    font-size: 13px;
  }
}
</style>
