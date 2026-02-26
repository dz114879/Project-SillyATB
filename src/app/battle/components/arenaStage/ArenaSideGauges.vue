<script setup lang="ts">
import { GAUGE_MAX } from '@/domain/battle/constants'

import type {
  ActionGaugeViewModel,
  VerticalGaugeViewModel,
} from '../../composables/arenaStage/useArenaGaugeModels'

const props = defineProps<{
  isBarGaugeStyle: boolean
  allyActionGauge: ActionGaugeViewModel | null
  enemyActionGauge: ActionGaugeViewModel | null
  allyMoveGauge: VerticalGaugeViewModel | null
  enemyMoveGauge: VerticalGaugeViewModel | null
}>()
</script>

<template>
  <div v-if="props.isBarGaugeStyle && (props.allyActionGauge || props.allyMoveGauge)" class="battle-view__side-gauges battle-view__side-gauges--ally">
    <div v-if="props.allyActionGauge" class="battle-view__action-gauge">
      <span class="battle-view__action-gauge-max">{{ GAUGE_MAX }}</span>
      <div class="battle-view__action-gauge-track">
        <div class="battle-view__action-gauge-fill" :style="{ height: props.allyActionGauge.fillHeight }" />
        <span class="battle-view__action-gauge-value" :style="{ bottom: props.allyActionGauge.markerBottom }">{{ props.allyActionGauge.valueText }}</span>
      </div>
      <span class="battle-view__action-gauge-min">0</span>
    </div>

    <div v-if="props.allyMoveGauge" class="battle-view__side-move-gauge">
      <div class="battle-view__side-move-gauge-track">
        <div class="battle-view__side-move-gauge-fill" :style="{ height: props.allyMoveGauge.fillHeight }" />
      </div>
      <span class="battle-view__side-move-gauge-value">{{ props.allyMoveGauge.valueText }}</span>
    </div>
  </div>

  <div v-if="props.isBarGaugeStyle && (props.enemyActionGauge || props.enemyMoveGauge)" class="battle-view__side-gauges battle-view__side-gauges--enemy">
    <div v-if="props.enemyActionGauge" class="battle-view__action-gauge">
      <span class="battle-view__action-gauge-max">{{ GAUGE_MAX }}</span>
      <div class="battle-view__action-gauge-track">
        <div class="battle-view__action-gauge-fill" :style="{ height: props.enemyActionGauge.fillHeight }" />
        <span class="battle-view__action-gauge-value" :style="{ bottom: props.enemyActionGauge.markerBottom }">{{ props.enemyActionGauge.valueText }}</span>
      </div>
      <span class="battle-view__action-gauge-min">0</span>
    </div>

    <div v-if="props.enemyMoveGauge" class="battle-view__side-move-gauge">
      <div class="battle-view__side-move-gauge-track">
        <div class="battle-view__side-move-gauge-fill" :style="{ height: props.enemyMoveGauge.fillHeight }" />
      </div>
      <span class="battle-view__side-move-gauge-value">{{ props.enemyMoveGauge.valueText }}</span>
    </div>
  </div>
</template>

<style scoped>
.battle-view__side-gauges {
  position: absolute;
  top: 118px;
  bottom: 72px;
  width: 36px;
  z-index: 4;
  display: flex;
  align-items: stretch;
  gap: 4px;
  pointer-events: none;
}

.battle-view__side-gauges--ally {
  left: 10px;
}

.battle-view__side-gauges--enemy {
  right: 10px;
}

.battle-view__action-gauge {
  width: 24px;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  align-items: center;
  justify-items: center;
  gap: 2px;
}

.battle-view__action-gauge-track {
  width: 100%;
  height: 100%;
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 12px;
  background: var(--atb-gauge-action-track);
  overflow: hidden;
  position: relative;
}

.battle-view__action-gauge-fill {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--atb-gauge-action-fill);
  border-radius: inherit;
}

.battle-view__action-gauge-max,
.battle-view__action-gauge-min {
  font-size: 9px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.75);
  font-variant-numeric: tabular-nums;
}

.battle-view__action-gauge-value {
  position: absolute;
  left: 50%;
  transform: translate(-50%, 50%);
  min-width: 22px;
  padding: 1px 3px;
  border-radius: 8px;
  background: rgba(6, 8, 14, 0.68);
  color: rgba(255, 255, 255, 0.94);
  text-align: center;
  font-size: 9px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.battle-view__side-move-gauge {
  width: 8px;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  align-items: end;
  gap: 2px;
}

.battle-view__side-move-gauge-track {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.26);
  background: rgba(0, 0, 0, 0.48);
  overflow: hidden;
  position: relative;
}

.battle-view__side-move-gauge-fill {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(123, 234, 161, 0.9), rgba(50, 218, 116, 0.95));
}

.battle-view__side-move-gauge-value {
  color: rgba(255, 255, 255, 0.9);
  font-size: 8px;
  line-height: 1;
  writing-mode: vertical-rl;
  transform: scale(-1);
}

@media (max-width: 900px) {
  .battle-view__action-gauge {
    width: 18px;
  }
}
</style>
