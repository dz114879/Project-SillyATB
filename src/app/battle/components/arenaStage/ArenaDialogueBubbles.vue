<script setup lang="ts">
import type { ArenaDialogueBubbleViewModel } from '../../composables/arenaStage/dialogueBubble/types'

defineProps<{
  allyBubbleVm: ArenaDialogueBubbleViewModel
  enemyBubbleVm: ArenaDialogueBubbleViewModel
}>()
</script>

<template>
  <div class="battle-view__dialogue-layer" aria-live="polite" aria-atomic="false">
    <Transition name="battle-view-dialogue-bubble">
      <p
        v-if="allyBubbleVm.visible && allyBubbleVm.text"
        :key="`ally-dialogue-${allyBubbleVm.renderKey}`"
        class="battle-view__dialogue-bubble battle-view__dialogue-bubble--ally"
      >
        {{ allyBubbleVm.text }}
      </p>
    </Transition>

    <Transition name="battle-view-dialogue-bubble">
      <p
        v-if="enemyBubbleVm.visible && enemyBubbleVm.text"
        :key="`enemy-dialogue-${enemyBubbleVm.renderKey}`"
        class="battle-view__dialogue-bubble battle-view__dialogue-bubble--enemy"
      >
        {{ enemyBubbleVm.text }}
      </p>
    </Transition>
  </div>
</template>

<style scoped>
.battle-view__dialogue-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
}

.battle-view__dialogue-bubble {
  --dialogue-bubble-shift-x: -50%;
  position: absolute;
  bottom: calc(42px + (var(--arena-portrait-width) * 1.42));
  max-width: min(42vw, 270px);
  min-width: 88px;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid rgba(255, 255, 255, 0.32);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(241, 246, 255, 0.9));
  color: #1e2b42;
  font-size: 12px;
  line-height: 1.35;
  letter-spacing: 0.2px;
  font-weight: 600;
  border-radius: 10px;
  box-shadow:
    0 8px 20px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.64);
  white-space: pre-wrap;
  word-break: break-word;
  transform: translate(var(--dialogue-bubble-shift-x), -100%);
  transition: left var(--arena-move-transition-ms) linear;
}

.battle-view__dialogue-bubble--ally {
  --dialogue-bubble-shift-x: -22%;
  left: calc(50% - var(--arena-portrait-offset) + (var(--arena-portrait-width) * 0.25));
}

.battle-view__dialogue-bubble--enemy {
  --dialogue-bubble-shift-x: -78%;
  left: calc(50% + var(--arena-portrait-offset) - (var(--arena-portrait-width) * 0.25));
}

.battle-view-dialogue-bubble-enter-active,
.battle-view-dialogue-bubble-leave-active {
  transition:
    opacity 140ms ease,
    transform 160ms ease;
}

.battle-view-dialogue-bubble-enter-from,
.battle-view-dialogue-bubble-leave-to {
  opacity: 0;
  transform: translate(var(--dialogue-bubble-shift-x), calc(-100% + 8px)) scale(0.96);
}

.battle-view-dialogue-bubble-enter-to,
.battle-view-dialogue-bubble-leave-from {
  opacity: 1;
  transform: translate(var(--dialogue-bubble-shift-x), -100%) scale(1);
}

@media (max-width: 900px) {
  .battle-view__dialogue-bubble {
    max-width: min(56vw, 220px);
    font-size: 11px;
    padding: 7px 9px;
    bottom: calc(38px + (var(--arena-portrait-width) * 1.32));
  }
}
</style>
