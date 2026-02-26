<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  modelValue: number
  min: number
  max: number
  step?: number
  disabled?: boolean
}>(), {
  step: 1,
  disabled: false,
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: number): void
}>()

const normalizedStep = computed(() => {
  return Number.isFinite(props.step) && props.step > 0 ? props.step : 1
})

const displayValue = computed(() => {
  const stepText = String(normalizedStep.value)
  const decimalIndex = stepText.indexOf('.')

  if (decimalIndex < 0) {
    return String(Math.round(props.modelValue))
  }

  const decimalLength = stepText.length - decimalIndex - 1

  return props.modelValue.toFixed(decimalLength)
})

function handleInput(event: Event): void {
  const target = event.target as HTMLInputElement
  const nextValue = Number(target.value)

  if (!Number.isFinite(nextValue)) {
    return
  }

  emit('update:modelValue', nextValue)
}
</script>

<template>
  <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[10px]">
    <input
      class="m-0 w-full accent-atb-focus disabled:opacity-55"
      type="range"
      :value="modelValue"
      :min="min"
      :max="max"
      :step="normalizedStep"
      :disabled="disabled"
      @input="handleInput"
    >

    <div class="min-w-[52px] text-right text-xs tabular-nums text-atb-muted">
      <slot name="value" :value="displayValue">
        {{ displayValue }}
      </slot>
    </div>
  </div>
</template>
