<script setup lang="ts">
import type { HorizontalGaugeViewModel } from '../../composables/arenaStage/useArenaGaugeModels'

type ResourceType = 'hp' | 'mp'

const props = defineProps<{
  allyHpGauge: HorizontalGaugeViewModel | null
  enemyHpGauge: HorizontalGaugeViewModel | null
  allyMpGauge: HorizontalGaugeViewModel | null
  enemyMpGauge: HorizontalGaugeViewModel | null
  hpLabel: string
  mpLabel: string
  distanceLabel: string
  battleDistance: number
}>()

const emit = defineEmits<{
  (event: 'resource-hover-start', type: ResourceType, gauge: HorizontalGaugeViewModel, mouseEvent: MouseEvent): void
  (event: 'resource-hover-move', type: ResourceType, gauge: HorizontalGaugeViewModel, mouseEvent: MouseEvent): void
  (event: 'resource-hover-end'): void
}>()

function onResourceHoverStart(type: ResourceType, gauge: HorizontalGaugeViewModel | null, mouseEvent: MouseEvent): void {
  if (!gauge) {
    return
  }

  emit('resource-hover-start', type, gauge, mouseEvent)
}

function onResourceHoverMove(type: ResourceType, gauge: HorizontalGaugeViewModel | null, mouseEvent: MouseEvent): void {
  if (!gauge) {
    return
  }

  emit('resource-hover-move', type, gauge, mouseEvent)
}

function onResourceHoverEnd(): void {
  emit('resource-hover-end')
}
</script>

<template>
  <div class="battle-view__resource-row battle-view__resource-row--hp grid grid-cols-2 gap-3">
    <div
      v-if="props.allyHpGauge"
      class="pointer-events-auto relative h-7 w-[72%] justify-self-start overflow-hidden rounded-xl border-2 border-white/35 bg-[var(--atb-gauge-hp-track)] shadow-[inset_0_1px_2px_rgba(255,255,255,0.14)] transition duration-150 ease-out hover:-translate-y-[1px] hover:border-white/60 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.24),0_8px_16px_rgba(0,0,0,0.35)]"
      @mouseenter="onResourceHoverStart('hp', props.allyHpGauge, $event)"
      @mousemove="onResourceHoverMove('hp', props.allyHpGauge, $event)"
      @mouseleave="onResourceHoverEnd"
    >
      <span class="pointer-events-none absolute left-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/90 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.hpLabel }}</span>
      <div
        class="absolute inset-y-0 left-0 rounded-[inherit] [background:var(--atb-gauge-hp-fill)] transition-[width] duration-150 ease-linear"
        :style="{ width: props.allyHpGauge.fillWidth }"
      />
      <span class="pointer-events-none absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/95 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.allyHpGauge.valueText }}</span>
    </div>

    <div
      v-if="props.enemyHpGauge"
      class="pointer-events-auto relative h-7 w-[72%] justify-self-end overflow-hidden rounded-xl border-2 border-white/35 bg-[var(--atb-gauge-hp-track)] shadow-[inset_0_1px_2px_rgba(255,255,255,0.14)] transition duration-150 ease-out hover:-translate-y-[1px] hover:border-white/60 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.24),0_8px_16px_rgba(0,0,0,0.35)]"
      @mouseenter="onResourceHoverStart('hp', props.enemyHpGauge, $event)"
      @mousemove="onResourceHoverMove('hp', props.enemyHpGauge, $event)"
      @mouseleave="onResourceHoverEnd"
    >
      <span class="pointer-events-none absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/90 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.hpLabel }}</span>
      <div
        class="absolute inset-y-0 right-0 rounded-[inherit] [background:var(--atb-gauge-hp-fill)] transition-[width] duration-150 ease-linear"
        :style="{ width: props.enemyHpGauge.fillWidth }"
      />
      <span class="pointer-events-none absolute left-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/95 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.enemyHpGauge.valueText }}</span>
    </div>
  </div>

  <div class="battle-view__resource-row battle-view__resource-row--mp grid grid-cols-2 gap-3 opacity-[0.95]">
    <div
      v-if="props.allyMpGauge"
      class="pointer-events-auto relative h-6 w-[72%] justify-self-start overflow-hidden rounded-xl border-2 border-white/35 bg-[var(--atb-gauge-mp-track)] shadow-[inset_0_1px_2px_rgba(255,255,255,0.12)] transition duration-150 ease-out hover:-translate-y-[1px] hover:border-white/60 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.22),0_8px_16px_rgba(0,0,0,0.32)]"
      @mouseenter="onResourceHoverStart('mp', props.allyMpGauge, $event)"
      @mousemove="onResourceHoverMove('mp', props.allyMpGauge, $event)"
      @mouseleave="onResourceHoverEnd"
    >
      <span class="pointer-events-none absolute left-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/90 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.mpLabel }}</span>
      <div
        class="absolute inset-y-0 left-0 rounded-[inherit] [background:var(--atb-gauge-mp-fill)] transition-[width] duration-150 ease-linear"
        :style="{ width: props.allyMpGauge.fillWidth }"
      />
      <span class="pointer-events-none absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/95 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.allyMpGauge.valueText }}</span>
      <span
        v-if="props.allyMpGauge.isZeroMax"
        class="pointer-events-none absolute inset-0 grid place-items-center text-[11px] font-bold tracking-wide text-[var(--atb-gauge-disabled-cross)] drop-shadow-[0_0_8px_rgba(0,0,0,0.35)]"
      >
        ✕
      </span>
    </div>

    <div
      v-if="props.enemyMpGauge"
      class="pointer-events-auto relative h-6 w-[72%] justify-self-end overflow-hidden rounded-xl border-2 border-white/35 bg-[var(--atb-gauge-mp-track)] shadow-[inset_0_1px_2px_rgba(255,255,255,0.12)] transition duration-150 ease-out hover:-translate-y-[1px] hover:border-white/60 hover:shadow-[0_0_0_1px_rgba(255,255,255,0.22),0_8px_16px_rgba(0,0,0,0.32)]"
      @mouseenter="onResourceHoverStart('mp', props.enemyMpGauge, $event)"
      @mousemove="onResourceHoverMove('mp', props.enemyMpGauge, $event)"
      @mouseleave="onResourceHoverEnd"
    >
      <span class="pointer-events-none absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/90 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.mpLabel }}</span>
      <div
        class="absolute inset-y-0 right-0 rounded-[inherit] [background:var(--atb-gauge-mp-fill)] transition-[width] duration-150 ease-linear"
        :style="{ width: props.enemyMpGauge.fillWidth }"
      />
      <span class="pointer-events-none absolute left-2 top-1/2 inline-flex -translate-y-1/2 items-center rounded bg-black/45 px-1.5 py-[1px] text-[11px] font-semibold leading-none text-white/95 [font-variant-numeric:tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{{ props.enemyMpGauge.valueText }}</span>
      <span
        v-if="props.enemyMpGauge.isZeroMax"
        class="pointer-events-none absolute inset-0 grid place-items-center text-[11px] font-bold tracking-wide text-[var(--atb-gauge-disabled-cross)] drop-shadow-[0_0_8px_rgba(0,0,0,0.35)]"
      >
        ✕
      </span>
    </div>
  </div>

  <div class="battle-view__distance-center absolute left-1/2 top-0 flex h-12 min-w-[110px] -translate-x-1/2 items-start justify-center rounded-lg px-3 pt-px max-[900px]:h-10 max-[900px]:min-w-[90px] max-[900px]:px-1.5">
    <strong class="battle-view__distance-value relative inline-block text-[clamp(32px,3.2vw,42px)] font-extrabold leading-none [font-variant-numeric:tabular-nums] max-[900px]:text-[clamp(26px,6vw,34px)]">
      {{ props.battleDistance.toFixed(0) }}
      <span class="battle-view__distance-label absolute bottom-0 left-0 whitespace-nowrap text-[10px] font-medium leading-none text-white/[0.52] [transform:translate(-128%,46%)] max-[900px]:text-[9px] max-[900px]:[transform:translate(-120%,42%)]">{{ props.distanceLabel }}</span>
    </strong>
  </div>
</template>
