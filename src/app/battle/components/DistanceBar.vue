<script setup lang="ts">
import { computed } from 'vue'

import type { Character } from '@/domain/battle/types'

import { useI18n } from '../useI18n'

const props = defineProps<{
  ally: Character | null
  enemy: Character | null
}>()

const { t } = useI18n()

const distance = computed(() => {
  if (!props.ally || !props.enemy) {
    return 0
  }

  return Math.abs(props.ally.position - props.enemy.position)
})

const minCollisionDistance = computed(() => {
  if (!props.ally || !props.enemy) {
    return 0
  }

  return props.ally.size + props.enemy.size
})
</script>

<template>
  <section class="rounded-xl border border-atb-border bg-atb-panel p-3">
    <header class="mb-2 flex flex-wrap items-baseline gap-[10px]">
      <h3 class="m-0">{{ t('distance.title') }}</h3>
      <span>{{ t('labels.distance') }}: {{ distance.toFixed(0) }}</span>
      <span>{{ t('distance.minDistance') }}: {{ minCollisionDistance.toFixed(0) }}</span>
    </header>
  </section>
</template>
