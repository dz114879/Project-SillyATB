<script setup lang="ts">
import type { ArenaStatusViewModel } from '../../composables/arenaStage/useArenaStatusModels'

interface ArenaStatusEntry {
  runtimeKey: string
  status: ArenaStatusViewModel
}

const props = defineProps<{
  allyEntries: ArenaStatusEntry[]
  enemyEntries: ArenaStatusEntry[]
  tooltipId: string
  isStatusActive: (runtimeKey: string) => boolean
  isStatusLocked: (runtimeKey: string) => boolean
  getStatusAriaLabel: (status: ArenaStatusViewModel) => string
  isStatusIconUrlFailed: (iconUrl: string) => boolean
}>()

const emit = defineEmits<{
  (event: 'status-mouse-enter', runtimeKey: string, mouseEvent: MouseEvent): void
  (event: 'status-mouse-move', runtimeKey: string, mouseEvent: MouseEvent): void
  (event: 'status-mouse-leave', runtimeKey: string): void
  (event: 'status-click', runtimeKey: string, mouseEvent: MouseEvent): void
  (event: 'status-focus', runtimeKey: string, focusEvent: FocusEvent): void
  (event: 'status-blur', runtimeKey: string): void
  (event: 'status-keydown', runtimeKey: string, keyEvent: KeyboardEvent): void
  (event: 'status-icon-error', iconUrl: string | null): void
}>()

function onStatusMouseEnter(runtimeKey: string, mouseEvent: MouseEvent): void {
  emit('status-mouse-enter', runtimeKey, mouseEvent)
}

function onStatusMouseMove(runtimeKey: string, mouseEvent: MouseEvent): void {
  emit('status-mouse-move', runtimeKey, mouseEvent)
}

function onStatusMouseLeave(runtimeKey: string): void {
  emit('status-mouse-leave', runtimeKey)
}

function onStatusClick(runtimeKey: string, mouseEvent: MouseEvent): void {
  emit('status-click', runtimeKey, mouseEvent)
}

function onStatusFocus(runtimeKey: string, focusEvent: FocusEvent): void {
  emit('status-focus', runtimeKey, focusEvent)
}

function onStatusBlur(runtimeKey: string): void {
  emit('status-blur', runtimeKey)
}

function onStatusKeydown(runtimeKey: string, keyEvent: KeyboardEvent): void {
  emit('status-keydown', runtimeKey, keyEvent)
}

function onStatusIconError(iconUrl: string | null): void {
  emit('status-icon-error', iconUrl)
}
</script>

<template>
  <div class="battle-view__status-row">
    <div class="battle-view__status-slot battle-view__status-slot--ally">
      <div
        v-if="props.allyEntries.length > 0"
        class="battle-view__status-stack battle-view__status-stack--ally"
      >
        <button
          v-for="entry in props.allyEntries"
          :key="entry.runtimeKey"
          type="button"
          class="battle-view__status-icon"
          :class="{
            'battle-view__status-icon--active': props.isStatusActive(entry.runtimeKey),
            'battle-view__status-icon--locked': props.isStatusLocked(entry.runtimeKey),
          }"
          data-arena-status-trigger="true"
          :aria-label="props.getStatusAriaLabel(entry.status)"
          :aria-expanded="props.isStatusLocked(entry.runtimeKey) ? 'true' : 'false'"
          :aria-controls="props.tooltipId"
          @mouseenter="onStatusMouseEnter(entry.runtimeKey, $event)"
          @mousemove="onStatusMouseMove(entry.runtimeKey, $event)"
          @mouseleave="onStatusMouseLeave(entry.runtimeKey)"
          @click="onStatusClick(entry.runtimeKey, $event)"
          @focus="onStatusFocus(entry.runtimeKey, $event)"
          @blur="onStatusBlur(entry.runtimeKey)"
          @keydown="onStatusKeydown(entry.runtimeKey, $event)"
        >
          <img
            v-if="entry.status.iconUrl && !props.isStatusIconUrlFailed(entry.status.iconUrl)"
            :src="entry.status.iconUrl"
            alt=""
            aria-hidden="true"
            @error="onStatusIconError(entry.status.iconUrl)"
          >
          <span v-else class="battle-view__status-fallback">{{ entry.status.fallbackText }}</span>
          <span class="battle-view__status-duration">{{ entry.status.durationText }}</span>
          <span v-if="entry.status.stackText" class="battle-view__status-stack-count">{{ entry.status.stackText }}</span>
        </button>
      </div>
    </div>

    <div class="battle-view__status-slot battle-view__status-slot--enemy">
      <div
        v-if="props.enemyEntries.length > 0"
        class="battle-view__status-stack battle-view__status-stack--enemy"
      >
        <button
          v-for="entry in props.enemyEntries"
          :key="entry.runtimeKey"
          type="button"
          class="battle-view__status-icon"
          :class="{
            'battle-view__status-icon--active': props.isStatusActive(entry.runtimeKey),
            'battle-view__status-icon--locked': props.isStatusLocked(entry.runtimeKey),
          }"
          data-arena-status-trigger="true"
          :aria-label="props.getStatusAriaLabel(entry.status)"
          :aria-expanded="props.isStatusLocked(entry.runtimeKey) ? 'true' : 'false'"
          :aria-controls="props.tooltipId"
          @mouseenter="onStatusMouseEnter(entry.runtimeKey, $event)"
          @mousemove="onStatusMouseMove(entry.runtimeKey, $event)"
          @mouseleave="onStatusMouseLeave(entry.runtimeKey)"
          @click="onStatusClick(entry.runtimeKey, $event)"
          @focus="onStatusFocus(entry.runtimeKey, $event)"
          @blur="onStatusBlur(entry.runtimeKey)"
          @keydown="onStatusKeydown(entry.runtimeKey, $event)"
        >
          <img
            v-if="entry.status.iconUrl && !props.isStatusIconUrlFailed(entry.status.iconUrl)"
            :src="entry.status.iconUrl"
            alt=""
            aria-hidden="true"
            @error="onStatusIconError(entry.status.iconUrl)"
          >
          <span v-else class="battle-view__status-fallback">{{ entry.status.fallbackText }}</span>
          <span class="battle-view__status-duration">{{ entry.status.durationText }}</span>
          <span v-if="entry.status.stackText" class="battle-view__status-stack-count">{{ entry.status.stackText }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.battle-view__status-row {
  min-height: calc(var(--arena-status-icon-size) + 4px);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 8px;
  margin-top: 2px;
  pointer-events: auto;
}

.battle-view__status-slot {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  pointer-events: auto;
}

.battle-view__status-slot--ally {
  justify-content: flex-start;
}

.battle-view__status-slot--enemy {
  justify-content: flex-end;
}

.battle-view__status-stack {
  max-width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  pointer-events: auto;
  background: var(--atb-gauge-status-bg);
}

.battle-view__status-stack--enemy {
  justify-content: flex-end;
}

.battle-view__status-icon {
  position: relative;
  width: var(--arena-status-icon-size);
  height: var(--arena-status-icon-size);
  border-radius: 5px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(0, 0, 0, 0.26);
  display: grid;
  place-items: center;
  appearance: none;
  color: inherit;
  margin: 0;
  padding: 0;
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.battle-view__status-icon:hover,
.battle-view__status-icon:focus-visible,
.battle-view__status-icon--active {
  border-color: rgba(180, 224, 255, 0.85);
  transform: translateY(-1px) scale(1.04);
  box-shadow: 0 0 0 1px rgba(180, 224, 255, 0.42), 0 0 10px rgba(80, 160, 255, 0.35);
}

.battle-view__status-icon--locked {
  border-color: rgba(255, 226, 164, 0.95);
  box-shadow: 0 0 0 1px rgba(255, 226, 164, 0.5), 0 0 12px rgba(255, 200, 95, 0.34);
}

.battle-view__status-icon:focus-visible {
  outline: 2px solid var(--atb-focus-color);
  outline-offset: 1px;
}

.battle-view__status-icon img {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
  object-fit: cover;
}

.battle-view__status-fallback {
  font-size: 9px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.3px;
  color: rgba(255, 255, 255, 0.9);
}

.battle-view__status-duration {
  position: absolute;
  right: 1px;
  bottom: 1px;
  min-width: 11px;
  padding: 0 1px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.72);
  font-size: 9px;
  line-height: 1.1;
  text-align: center;
  color: rgba(255, 255, 255, 0.95);
}

.battle-view__status-stack-count {
  position: absolute;
  left: 1px;
  top: 1px;
  min-width: 11px;
  padding: 0 1px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.72);
  font-size: 9px;
  line-height: 1.1;
  text-align: center;
  color: rgba(255, 255, 255, 0.95);
}
</style>
