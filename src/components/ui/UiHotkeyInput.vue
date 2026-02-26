<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from 'vue'

import {
  normalizeKeyCode,
} from '@/app/battle/hotkeys/hotkeyBinding'
import { useI18n } from '@/app/battle/useI18n'

const props = withDefaults(defineProps<{
  modelValue: string
  disabled?: boolean
  blacklistCodes?: string[]
  feedbackMessage?: string
}>(), {
  disabled: false,
  blacklistCodes: () => [],
  feedbackMessage: '',
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const HOTKEY_CAPTURE_EVENT = 'atb:hotkey-capture-start'
const captureId = Symbol('ui-hotkey-input-capture')

const { t } = useI18n()

const isCapturing = ref(false)
const localFeedback = ref('')

const blacklistSet = computed(() => new Set(props.blacklistCodes))

const displayValue = computed(() => {
  return props.modelValue || t('settings.hotkey.unbound')
})

const resolvedFeedback = computed(() => {
  return localFeedback.value || props.feedbackMessage
})

const captureButtonClass = computed(() => [
  'min-h-[34px] cursor-pointer rounded-lg border bg-atb-panel px-2 text-xs font-mono text-atb-text disabled:cursor-not-allowed disabled:opacity-60',
  isCapturing.value
    ? 'border-atb-focus shadow-[inset_0_0_0_1px_var(--atb-focus-color)]'
    : 'border-atb-border',
])

function stopCapturing(): void {
  isCapturing.value = false
}

function handleCaptureTrigger(): void {
  if (props.disabled) {
    return
  }

  window.dispatchEvent(new CustomEvent(HOTKEY_CAPTURE_EVENT, { detail: captureId }))

  isCapturing.value = true
  localFeedback.value = t('settings.hotkey.pressAnyKey')
}

function handleClearBinding(): void {
  if (props.disabled) {
    return
  }

  stopCapturing()
  localFeedback.value = ''
  emit('update:modelValue', '')
}

function handleWindowKeydown(event: KeyboardEvent): void {
  if (!isCapturing.value) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  if (event.repeat) {
    return
  }

  const normalizedCode = normalizeKeyCode(event.code, false)

  if (!normalizedCode) {
    localFeedback.value = t('settings.hotkey.invalidCode', { key: event.code })
    stopCapturing()
    return
  }

  if (blacklistSet.value.has(normalizedCode)) {
    localFeedback.value = t('settings.hotkey.blockedByBlacklist', { key: normalizedCode })
    stopCapturing()
    return
  }

  localFeedback.value = ''
  emit('update:modelValue', normalizedCode)
  stopCapturing()
}

function handleCaptureStartEvent(event: Event): void {
  const customEvent = event as CustomEvent<symbol>

  if (customEvent.detail === captureId) {
    return
  }

  stopCapturing()
}

onMounted(() => {
  window.addEventListener('keydown', handleWindowKeydown, true)
  window.addEventListener(HOTKEY_CAPTURE_EVENT, handleCaptureStartEvent)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleWindowKeydown, true)
  window.removeEventListener(HOTKEY_CAPTURE_EVENT, handleCaptureStartEvent)
})
</script>

<template>
  <div class="grid gap-1.5">
    <button
      type="button"
      :class="captureButtonClass"
      :disabled="disabled"
      @click="handleCaptureTrigger"
    >
      {{ isCapturing ? t('settings.hotkey.waitingForKey') : displayValue }}
    </button>

    <button
      type="button"
      class="min-h-[34px] cursor-pointer rounded-lg border border-atb-border bg-atb-panel px-2 text-xs text-atb-muted disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="disabled"
      @click="handleClearBinding"
    >
      {{ t('settings.hotkey.clearBinding') }}
    </button>

    <p v-if="resolvedFeedback" class="m-0 text-xs text-atb-muted">
      {{ resolvedFeedback }}
    </p>
  </div>
</template>
