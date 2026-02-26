<script setup lang="ts">
import { computed } from 'vue'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

const props = withDefaults(defineProps<{
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  block?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  block: false,
})

const emit = defineEmits<{
  (event: 'click', payload: MouseEvent): void
}>()

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'border-atb-btn-border bg-atb-btn text-atb-btn-text',
  secondary: 'border-atb-btn-secondary-border bg-atb-btn-secondary text-atb-btn-secondary-text',
  ghost: 'border-atb-border bg-transparent text-atb-text',
  danger: 'border-atb-btn-danger-border bg-atb-btn-danger text-atb-btn-danger-text',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-[10px] py-[6px]',
  md: 'px-3 py-2',
  lg: 'px-[14px] py-[10px]',
}

const classList = computed(() => [
  'inline-flex cursor-pointer items-center justify-center rounded-atb border text-atb font-semibold leading-none transition-[filter] duration-150 ease-in hover:enabled:brightness-105 disabled:cursor-not-allowed disabled:opacity-50',
  variantClasses[props.variant],
  sizeClasses[props.size],
  props.block && 'w-full',
])

function handleClick(event: MouseEvent): void {
  if (props.disabled) {
    return
  }

  emit('click', event)
}
</script>

<template>
  <button :class="classList" :disabled="disabled" type="button" @click="handleClick">
    <slot />
  </button>
</template>
