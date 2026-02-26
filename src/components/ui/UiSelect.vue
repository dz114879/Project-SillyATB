<script setup lang="ts">
import { computed } from 'vue'

export interface UiSelectOption {
  label: string
  value: string | number | boolean
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue: string | number | boolean | null
  options: UiSelectOption[]
  disabled?: boolean
  placeholder?: string
}>(), {
  disabled: false,
  placeholder: '',
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string | number | boolean | null): void
  (event: 'change', value: string | number | boolean | null): void
}>()

const selectedValue = computed(() => {
  if (props.modelValue === null) {
    return ''
  }

  return String(props.modelValue)
})

function handleChange(event: Event): void {
  const target = event.target as HTMLSelectElement
  const nextRawValue = target.value

  if (nextRawValue === '') {
    emit('update:modelValue', null)
    emit('change', null)
    return
  }

  const option = props.options.find((item) => String(item.value) === nextRawValue)
  const nextValue = option ? option.value : nextRawValue

  emit('update:modelValue', nextValue)
  emit('change', nextValue)
}
</script>

<template>
  <select
    class="min-h-[34px] w-full rounded-atb-select border border-atb-select-border bg-atb-select px-[10px] py-[6px] text-atb text-atb-select-text outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-atb-focus disabled:opacity-60"
    :disabled="disabled"
    :value="selectedValue"
    @change="handleChange"
  >
    <option v-if="placeholder" value="">{{ placeholder }}</option>
    <option v-for="option in options" :key="`${option.value}`" :value="option.value" :disabled="option.disabled">
      {{ option.label }}
    </option>
  </select>
</template>
