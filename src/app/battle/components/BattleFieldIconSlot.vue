<script setup lang="ts">
import { computed } from 'vue'

import type { FieldState } from '@/domain/battle/types'

const props = withDefaults(defineProps<{
  fieldState: FieldState
  iconUrl: string | null
  tooltipEnabled?: boolean
}>(), {
  tooltipEnabled: false,
})

const fieldNameInitial = computed(() => {
  return props.fieldState.name.slice(0, 1) || '?'
})

const ariaLabel = computed(() => {
  return `场地效果：${props.fieldState.name}`
})

const fieldTriggerId = computed(() => {
  return props.fieldState.effectId ?? props.fieldState.id
})
</script>

<template>
  <div
    class="inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded border border-atb-border bg-atb-panel text-[10px] font-semibold text-atb-text"
    :data-field-trigger="tooltipEnabled ? fieldTriggerId : undefined"
    :aria-label="ariaLabel"
  >
    <img
      v-if="iconUrl"
      :src="iconUrl"
      :alt="fieldState.name"
      class="h-6 w-6 object-cover"
      loading="lazy"
      decoding="async"
    >

    <span v-else aria-hidden="true">{{ fieldNameInitial }}</span>
  </div>
</template>
