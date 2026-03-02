<script setup lang="ts">
import type { CSSProperties } from 'vue'

import type { Character } from '@/domain/battle/types'

import BattleDualRingGauge from '../BattleDualRingGauge.vue'
import ArenaDialogueBubbles from './ArenaDialogueBubbles.vue'
import type { ArenaDialogueBubbleViewModel } from '../../composables/arenaStage/dialogueBubble/types'


type InterruptFxTextType = 'interrupted' | 'critical' | 'evaded'

interface InterruptFxViewModel {
  showText: boolean
  textKey: number
  textType: InterruptFxTextType
}

const props = defineProps<{
  allyPortrait: string | null
  enemyPortrait: string | null
  allyParticipant: Character | null
  enemyParticipant: Character | null
  isDoubleRingGaugeStyle: boolean
  showAllyActionGauge: boolean
  showEnemyActionGauge: boolean
  showAllyMoveGauge: boolean
  showEnemyMoveGauge: boolean
  allyCastTrackVisible: boolean
  enemyCastTrackVisible: boolean
  allyCastFillStyle: CSSProperties
  enemyCastFillStyle: CSSProperties
  allyInterruptFx: InterruptFxViewModel
  enemyInterruptFx: InterruptFxViewModel
  allyRoleLabel: string
  enemyRoleLabel: string
  interruptedText: string
  criticalText: string
  evadedText: string
  allyBubbleVm: ArenaDialogueBubbleViewModel
  enemyBubbleVm: ArenaDialogueBubbleViewModel
}>()

const emit = defineEmits<{
  (event: 'ring-center-click', role: 'ally' | 'enemy'): void
  (event: 'portrait-error', role: 'ally' | 'enemy'): void
}>()

function onRingCenterClick(role: 'ally' | 'enemy'): void {
  emit('ring-center-click', role)
}

function onPortraitError(role: 'ally' | 'enemy'): void {
  emit('portrait-error', role)
}

function resolveInterruptText(textType: InterruptFxTextType): string {
  if (textType === 'critical') {
    return props.criticalText
  }

  if (textType === 'evaded') {
    return props.evadedText
  }

  return props.interruptedText
}
</script>

<template>
  <div class="battle-view__portrait-layer">
    <ArenaDialogueBubbles
      :ally-bubble-vm="props.allyBubbleVm"
      :enemy-bubble-vm="props.enemyBubbleVm"
    />
    <figure v-if="props.allyPortrait" class="battle-view__portrait battle-view__portrait--ally">
      <img :src="props.allyPortrait" :alt="props.allyParticipant?.name ?? props.allyRoleLabel" @error="onPortraitError('ally')">
      <BattleDualRingGauge
        v-if="props.isDoubleRingGaugeStyle && props.allyParticipant"
        class="battle-view__portrait-ring"
        role="ally"
        :action-gauge="props.allyParticipant.actionGauge"
        :move-gauge="props.allyParticipant.moveGauge"
        :show-action-ring="props.showAllyActionGauge"
        :show-move-ring="props.showAllyMoveGauge"
        @center-click="onRingCenterClick"
      />
      <div v-if="props.allyCastTrackVisible" class="battle-view__cast-overlay">
        <div class="battle-view__cast-track">
          <div class="battle-view__cast-fill" :style="props.allyCastFillStyle" />
        </div>
      </div>
      <span v-if="props.allyInterruptFx.showText" :key="`ally-text-${props.allyInterruptFx.textKey}`" class="battle-view__cast-interrupt-text">{{ resolveInterruptText(props.allyInterruptFx.textType) }}</span>
    </figure>

    <figure v-if="props.enemyPortrait" class="battle-view__portrait battle-view__portrait--enemy">
      <img :src="props.enemyPortrait" :alt="props.enemyParticipant?.name ?? props.enemyRoleLabel" @error="onPortraitError('enemy')">
      <BattleDualRingGauge
        v-if="props.isDoubleRingGaugeStyle && props.enemyParticipant"
        class="battle-view__portrait-ring"
        role="enemy"
        :action-gauge="props.enemyParticipant.actionGauge"
        :move-gauge="props.enemyParticipant.moveGauge"
        :show-action-ring="props.showEnemyActionGauge"
        :show-move-ring="props.showEnemyMoveGauge"
        @center-click="onRingCenterClick"
      />
      <div v-if="props.enemyCastTrackVisible" class="battle-view__cast-overlay">
        <div class="battle-view__cast-track">
          <div class="battle-view__cast-fill" :style="props.enemyCastFillStyle" />
        </div>
      </div>
      <span v-if="props.enemyInterruptFx.showText" :key="`enemy-text-${props.enemyInterruptFx.textKey}`" class="battle-view__cast-interrupt-text">{{ resolveInterruptText(props.enemyInterruptFx.textType) }}</span>
    </figure>
  </div>
</template>

<style scoped>
.battle-view__portrait-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}

.battle-view__portrait {
  position: absolute;
  bottom: 42px;
  width: var(--arena-portrait-width);
  max-width: calc(50% - 12px);
  margin: 0;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.35));
  will-change: left;
  transition: left var(--arena-move-transition-ms) linear;
}

.battle-view__portrait img {
  display: block;
  width: 100%;
  height: auto;
  max-height: min(300px, calc(100% - 86px));
  object-fit: contain;
  user-select: none;
}

.battle-view__portrait--ally {
  left: calc(50% - var(--arena-portrait-offset));
  transform: translateX(-50%);
}

.battle-view__portrait--enemy {
  left: calc(50% + var(--arena-portrait-offset));
  transform: translateX(-50%);
}

.battle-view__portrait-ring {
  position: absolute;
  top: 8px;
  z-index: 3;
  pointer-events: auto;
}

.battle-view__portrait--ally .battle-view__portrait-ring {
  left: auto;
  right: -72px;
}

.battle-view__portrait--enemy .battle-view__portrait-ring {
  left: -72px;
  right: auto;
}

.battle-view__cast-overlay {
  position: absolute;
  left: 50%;
  width: min(82%, 164px);
  top: 40%;
  transform: translate(-50%, -50%);
}

.battle-view__portrait--enemy .battle-view__cast-overlay {
  top: 41%;
}

.battle-view__cast-track {
  position: relative;
  height: 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  overflow: hidden;
  background: var(--atb-gauge-cast-track);
}

.battle-view__cast-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: var(--atb-gauge-cast-fill);
}

.battle-view__cast-interrupt-text {
  position: absolute;
  left: 50%;
  top: 38%;
  transform: translate(-50%, -50%);
  padding: 2px 6px;
  border-radius: 0;
  background: rgba(0, 0, 0, 0.52);
  color: var(--atb-gauge-interrupt-text);
  font-size: clamp(18px, 2.2vw, 26px);
  line-height: 1;
  letter-spacing: 0.8px;
  font-weight: 700;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  white-space: nowrap;
  animation: battle-view-interrupt-text 1400ms ease-out forwards;
}

@keyframes battle-view-interrupt-text {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3) rotate(-6deg);
  }

  12% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.05) rotate(-6deg);
  }

  20% {
    transform: translate(-50%, -50%) scale(0.98) rotate(-6deg);
  }

  30% {
    transform: translate(-50%, -50%) scale(1) rotate(-6deg);
  }

  75% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1) rotate(-6deg);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1) rotate(-6deg);
  }
}

@media (max-width: 1100px) {
  .battle-view__portrait {
    bottom: 38px;
  }

  .battle-view__portrait--ally .battle-view__portrait-ring {
    right: -84px;
    left: auto;
    top: 6px;
  }

  .battle-view__portrait--enemy .battle-view__portrait-ring {
    left: -84px;
    right: auto;
    top: 6px;
  }
}

@media (max-width: 900px) {
  .battle-view__cast-interrupt-text {
    padding: 2px 6px;
    font-size: clamp(16px, 5vw, 21px);
    top: 39%;
  }

  .battle-view__portrait--ally .battle-view__portrait-ring {
    right: -72px;
    left: auto;
    top: 4px;
    transform: scale(0.9);
    transform-origin: top right;
  }

  .battle-view__portrait--enemy .battle-view__portrait-ring {
    left: -72px;
    right: auto;
    top: 4px;
    transform: scale(0.9);
    transform-origin: top left;
  }
}
</style>
