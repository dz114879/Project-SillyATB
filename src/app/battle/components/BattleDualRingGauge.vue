<script setup lang="ts">
import { computed } from 'vue'

import { GAUGE_MAX } from '@/domain/battle/constants'

import { useI18n } from '../useI18n'

const props = withDefaults(defineProps<{
  role: 'ally' | 'enemy'
  actionGauge: number
  moveGauge: number
  showActionRing?: boolean
  showMoveRing?: boolean
}>(), {
  showActionRing: true,
  showMoveRing: true,
})

const emit = defineEmits<{
  (event: 'center-click', role: 'ally' | 'enemy'): void
}>()

const { t } = useI18n()

const centerX = 50
const centerY = 50
const actionRadius = 38
const moveRadius = 29
const actionStrokeWidth = 8
const moveStrokeWidth = 6

const gaugeId = `battle-ring-${Math.random().toString(36).slice(2, 10)}`
const actionGradientId = `${gaugeId}-action-gradient`
const moveGradientId = `${gaugeId}-move-gradient`
const trackGradientId = `${gaugeId}-track-gradient`
const ringGlowFilterId = `${gaugeId}-glow`

function clampRatio(rawValue: number): number {
  if (!Number.isFinite(rawValue)) {
    return 0
  }

  return Math.min(1, Math.max(0, rawValue / GAUGE_MAX))
}

const actionCircumference = computed(() => 2 * Math.PI * actionRadius)
const moveCircumference = computed(() => 2 * Math.PI * moveRadius)

const actionDashOffset = computed(() => {
  return actionCircumference.value * (1 - clampRatio(props.actionGauge))
})

const moveDashOffset = computed(() => {
  return moveCircumference.value * (1 - clampRatio(props.moveGauge))
})

function handleCenterClick(): void {
  emit('center-click', props.role)
}
</script>

<template>
  <div class="battle-dual-ring-gauge relative h-[88px] w-[88px]" :class="`battle-dual-ring-gauge--${role}`">
    <svg
      viewBox="0 0 100 100"
      class="battle-dual-ring-gauge__svg darkreader-ignore block h-full w-full overflow-visible"
      data-darkreader-ignore
      aria-hidden="true"
    >
      <defs>
        <linearGradient :id="actionGradientId" x1="12%" y1="88%" x2="84%" y2="8%">
          <stop offset="0%" stop-color="var(--atb-gauge-ring-action-start)" />
          <stop offset="100%" stop-color="var(--atb-gauge-ring-action-end)" />
        </linearGradient>

        <linearGradient :id="moveGradientId" x1="14%" y1="84%" x2="86%" y2="16%">
          <stop offset="0%" stop-color="var(--atb-gauge-ring-move-start)" />
          <stop offset="100%" stop-color="var(--atb-gauge-ring-move-end)" />
        </linearGradient>

        <linearGradient :id="trackGradientId" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="var(--atb-gauge-ring-track-inner)" />
          <stop offset="100%" stop-color="var(--atb-gauge-ring-track-outer)" />
        </linearGradient>

        <filter :id="ringGlowFilterId" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <template v-if="showActionRing">
        <circle
          class="battle-dual-ring-gauge__track"
          :cx="centerX"
          :cy="centerY"
          :r="actionRadius"
          :stroke="`url(#${trackGradientId})`"
          :stroke-width="actionStrokeWidth"
          transform="rotate(-90 50 50)"
        />
        <circle
          class="battle-dual-ring-gauge__track-highlight"
          :cx="centerX"
          :cy="centerY"
          :r="actionRadius"
          :stroke-width="actionStrokeWidth - 2"
          transform="rotate(-90 50 50)"
        />
        <circle
          class="battle-dual-ring-gauge__fill battle-dual-ring-gauge__fill--action"
          :cx="centerX"
          :cy="centerY"
          :r="actionRadius"
          :stroke="`url(#${actionGradientId})`"
          :stroke-width="actionStrokeWidth"
          :stroke-dasharray="actionCircumference"
          :stroke-dashoffset="actionDashOffset"
          :filter="`url(#${ringGlowFilterId})`"
          transform="rotate(-90 50 50)"
        />
      </template>

      <template v-if="showMoveRing">
        <circle
          class="battle-dual-ring-gauge__track"
          :cx="centerX"
          :cy="centerY"
          :r="moveRadius"
          :stroke="`url(#${trackGradientId})`"
          :stroke-width="moveStrokeWidth"
          transform="rotate(-90 50 50)"
        />
        <circle
          class="battle-dual-ring-gauge__track-highlight"
          :cx="centerX"
          :cy="centerY"
          :r="moveRadius"
          :stroke-width="moveStrokeWidth - 1.5"
          transform="rotate(-90 50 50)"
        />
        <circle
          class="battle-dual-ring-gauge__fill battle-dual-ring-gauge__fill--move"
          :cx="centerX"
          :cy="centerY"
          :r="moveRadius"
          :stroke="`url(#${moveGradientId})`"
          :stroke-width="moveStrokeWidth"
          :stroke-dasharray="moveCircumference"
          :stroke-dashoffset="moveDashOffset"
          :filter="`url(#${ringGlowFilterId})`"
          transform="rotate(-90 50 50)"
        />
      </template>
    </svg>

    <button
      type="button"
      class="battle-dual-ring-gauge__center absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-atb-gauge-ring-center-border bg-transparent p-0 text-atb-gauge-ring-center-icon isolate transition-[transform,box-shadow] duration-150 ease-out appearance-none"
      :aria-label="t('battle.aria.ringCenterAction')"
      @click="handleCenterClick"
    >
      <span class="battle-dual-ring-gauge__center-glow absolute inset-0 z-0 rounded-[inherit] opacity-[0.55]" />
      <span class="battle-dual-ring-gauge__center-core relative z-[1] grid h-full w-full place-items-center rounded-[inherit] bg-atb-gauge-ring-center-bg">
        <svg viewBox="0 0 24 24" class="battle-dual-ring-gauge__center-icon block h-[18px] w-[18px]" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8.17 2.76A10.1 10.1 0 0 1 12 2c1.31 0 2.61.26 3.83.76c1.21.5 2.31 1.24 3.24 2.17s1.67 2.03 2.17 3.24c.5 1.22.76 2.52.76 3.83c0 2.65-1.05 5.2-2.93 7.07A9.97 9.97 0 0 1 12 22a10.1 10.1 0 0 1-3.83-.76a10 10 0 0 1-3.24-2.17A9.97 9.97 0 0 1 2 12c0-2.65 1.05-5.2 2.93-7.07c.93-.93 2.03-1.67 3.24-2.17M12 17l1.56-3.42L17 12l-3.44-1.56L12 7l-1.57 3.44L7 12l3.43 1.58z"
          />
        </svg>
      </span>
    </button>
  </div>
</template>

<style scoped>
.battle-dual-ring-gauge__track,
.battle-dual-ring-gauge__fill,
.battle-dual-ring-gauge__track-highlight {
  fill: none;
}

.battle-dual-ring-gauge__track {
  stroke-opacity: 0.8;
}

.battle-dual-ring-gauge__track-highlight {
  stroke: var(--atb-gauge-ring-center-highlight);
  stroke-dasharray: none;
  stroke-linecap: butt;
  stroke-opacity: 0.18;
}

.battle-dual-ring-gauge__fill {
  stroke-linecap: round;
  transition: stroke-dashoffset 220ms linear;
}

.battle-dual-ring-gauge__fill--action {
  stroke-opacity: 0.95;
}

.battle-dual-ring-gauge__fill--move {
  stroke-opacity: 0.9;
}

.battle-dual-ring-gauge__center-glow {
  background: radial-gradient(circle at 30% 28%, var(--atb-gauge-ring-center-highlight), transparent 64%);
}

.battle-dual-ring-gauge__center-core {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.25),
    inset 0 -5px 12px rgba(0, 0, 0, 0.34),
    0 3px 10px var(--atb-gauge-ring-center-shadow);
}

.battle-dual-ring-gauge__center:hover {
  box-shadow: 0 0 0 1px var(--atb-focus-color);
}

.battle-dual-ring-gauge__center:hover .battle-dual-ring-gauge__center-glow {
  opacity: 0.8;
}

.battle-dual-ring-gauge__center:active {
  transform: translate(-50%, -50%) scale(0.96);
}

.battle-dual-ring-gauge__center-icon path {
  fill-rule: evenodd;
}
</style>
