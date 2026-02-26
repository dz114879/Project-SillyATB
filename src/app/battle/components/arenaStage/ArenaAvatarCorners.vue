<script setup lang="ts">
import type { Character } from '@/domain/battle/types'

const props = defineProps<{
  allyParticipant: Character | null
  enemyParticipant: Character | null
  allyAvatar: string
  enemyAvatar: string
  hasAllyAvatar: boolean
  hasEnemyAvatar: boolean
}>()

const emit = defineEmits<{
  (event: 'avatar-error', role: 'ally' | 'enemy'): void
  (event: 'avatar-click', role: 'ally' | 'enemy'): void
}>()

function handleAvatarClick(role: 'ally' | 'enemy'): void {
  emit('avatar-click', role)
}
function onAvatarError(role: 'ally' | 'enemy'): void {
  emit('avatar-error', role)
}
</script>

<template>
  <div class="battle-view__avatar-corners pointer-events-none absolute inset-x-[10px] top-[10px] z-[6] flex justify-between">
    <button
      v-if="props.allyParticipant"
      type="button"
      class="battle-view__corner-card battle-view__corner-card--ally pointer-events-auto"
      @click="handleAvatarClick('ally')"
    >
      <img
        :src="props.allyAvatar"
        :alt="props.allyParticipant.name"
        class="battle-view__corner-avatar"
        :class="{ 'battle-view__corner-avatar--placeholder': !props.hasAllyAvatar }"
        @error="onAvatarError('ally')"
      >
      <span class="absolute inset-x-0 bottom-0 grid min-h-9 content-end bg-atb-gauge-avatar-name-bg px-1.5 py-1 text-center text-[11px] leading-[1.2] text-white/95 [word-break:break-all] max-[900px]:min-h-7 max-[900px]:text-[10px]">{{ props.allyParticipant.name }}</span>
    </button>

    <button
      v-if="props.enemyParticipant"
      type="button"
      class="battle-view__corner-card battle-view__corner-card--enemy pointer-events-auto"
      @click="handleAvatarClick('enemy')"
    >
      <img
        :src="props.enemyAvatar"
        :alt="props.enemyParticipant.name"
        class="battle-view__corner-avatar"
        :class="{ 'battle-view__corner-avatar--placeholder': !props.hasEnemyAvatar }"
        @error="onAvatarError('enemy')"
      >
      <span class="absolute inset-x-0 bottom-0 grid min-h-9 content-end bg-atb-gauge-avatar-name-bg px-1.5 py-1 text-center text-[11px] leading-[1.2] text-white/95 [word-break:break-all] max-[900px]:min-h-7 max-[900px]:text-[10px]">{{ props.enemyParticipant.name }}</span>
    </button>
  </div>
</template>

<style scoped>
.battle-view__corner-card {
  width: 96px;
  height: 96px;
  margin: 0;
  position: relative;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(0, 0, 0, 0.18);
  overflow: hidden;
  cursor: pointer;
}

.battle-view__corner-card--ally {
  box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.34);
}

.battle-view__corner-card--enemy {
  box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.34);
}
.battle-view__corner-avatar {
  width: 96px;
  height: 96px;
  display: block;
  object-fit: cover;
}

.battle-view__corner-avatar--placeholder {
  opacity: 0;
}

@media (max-width: 900px) {
  .battle-view__corner-card,
  .battle-view__corner-avatar {
    width: 74px;
    height: 74px;
  }
}
</style>
