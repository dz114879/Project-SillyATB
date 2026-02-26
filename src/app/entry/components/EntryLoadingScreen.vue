<script setup lang="ts">
import AppLoadingScreen from '@/app/bootstrap/components/AppLoadingScreen.vue'
import type { BootstrapTaskState } from '@/app/bootstrap/types'

withDefaults(
  defineProps<{
    tasks: BootstrapTaskState[]
    totalDurationMs: number
    showEnterBattleButton?: boolean
  }>(),
  {
    showEnterBattleButton: false,
  },
)

const emit = defineEmits<{ (event: 'enter-battle'): void }>()

function handleEnterBattle(): void {
  emit('enter-battle')
}
</script>

<template>
  <AppLoadingScreen
    :tasks="tasks"
    :total-duration-ms="totalDurationMs"
    :show-enter-battle-button="showEnterBattleButton"
    @enter-battle="handleEnterBattle"
  />
</template>
