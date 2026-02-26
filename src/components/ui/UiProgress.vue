<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  value: number
  max: number
  min?: number
  label?: string
  showValue?: boolean
}>(), {
  min: 0,
  label: '',
  showValue: true,
})

const normalizedMax = computed(() => {
  return props.max <= props.min ? props.min + 1 : props.max
})

const clampedValue = computed(() => {
  return Math.min(normalizedMax.value, Math.max(props.min, props.value))
})

const percentage = computed(() => {
  const range = normalizedMax.value - props.min
  const current = clampedValue.value - props.min

  return Math.round((current / range) * 100)
})

const displayValue = computed(() => `${Math.round(clampedValue.value)} / ${Math.round(normalizedMax.value)}`)
</script>

<template>
  <div class="grid gap-1">
    <div v-if="label || $slots.label || showValue" class="flex items-center justify-between text-xs text-atb-muted">
      <slot name="label">
        <span class="font-semibold">{{ label }}</span>
      </slot>
      <span v-if="showValue">{{ displayValue }}</span>
    </div>

    <div class="relative h-2 w-full overflow-hidden rounded-full bg-atb-progress-track">
      <div
        class="h-full rounded-full bg-atb-progress-fill transition-[width] duration-100 ease-linear"
        :style="{ width: `${percentage}%` }"
      />
    </div>
  </div>
</template>
