<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from 'vue'

import {
  normalizeKeyCode,
  parseHotkeyList,
  stringifyHotkeyList,
} from '@/app/battle/hotkeys/hotkeyBinding'
import { useI18n } from '@/app/battle/useI18n'

const props = withDefaults(defineProps<{
  modelValue: string
  disabled?: boolean
  feedbackMessage?: string
}>(), {
  disabled: false,
  feedbackMessage: '',
})

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

const HOTKEY_CAPTURE_EVENT = 'atb:hotkey-capture-start'
const captureId = Symbol('ui-hotkey-list-capture')

const { t } = useI18n()

const isCapturing = ref(false)
const localFeedback = ref('')

const keyCodes = computed(() => parseHotkeyList(props.modelValue))

const resolvedFeedback = computed(() => {
  return localFeedback.value || props.feedbackMessage
})

const addButtonClass = computed(() => [
  'min-h-[34px] cursor-pointer rounded-lg border bg-atb-panel px-2 text-atb disabled:cursor-not-allowed disabled:opacity-60',
  isCapturing.value
    ? 'border-atb-focus shadow-[inset_0_0_0_1px_var(--atb-focus-color)]'
    : 'border-atb-border text-atb-text',
])

function stopCapturing(): void {
  isCapturing.value = false
}

function handleAddKey(): void {
  if (props.disabled) {
    return
  }

  window.dispatchEvent(new CustomEvent(HOTKEY_CAPTURE_EVENT, { detail: captureId }))

  isCapturing.value = true
  localFeedback.value = t('settings.hotkey.pressAnyKey')
}

function updateCodes(nextCodes: string[]): void {
  emit('update:modelValue', stringifyHotkeyList(nextCodes))
}

function handleRemoveKey(code: string): void {
  if (props.disabled) {
    return
  }

  const nextCodes = keyCodes.value.filter((item) => item !== code)
  updateCodes(nextCodes)
  localFeedback.value = ''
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

  if (keyCodes.value.includes(normalizedCode)) {
    localFeedback.value = t('settings.hotkey.blacklistAlreadyExists', { key: normalizedCode })
    stopCapturing()
    return
  }

  updateCodes([...keyCodes.value, normalizedCode])
  localFeedback.value = t('settings.hotkey.blacklistAdded', { key: normalizedCode })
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
    <div>
      <button
        type="button"
        :class="addButtonClass"
        :disabled="disabled"
        @click="handleAddKey"
      >
        {{ isCapturing ? t('settings.hotkey.waitingForKey') : t('settings.hotkey.addBlacklistKey') }}
      </button>
    </div>

    <div v-if="keyCodes.length > 0" class="flex flex-wrap gap-1.5">
      <span
        v-for="code in keyCodes"
        :key="code"
        class="inline-flex items-center gap-1.5 rounded-full border border-atb-border bg-atb-panel px-1.5 py-0.5 font-mono text-xs text-atb-text"
      >
        <span>{{ code }}</span>
        <button
          type="button"
          class="cursor-pointer border-none bg-transparent text-atb-muted disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="disabled"
          @click="handleRemoveKey(code)"
        >
          ×
        </button>
      </span>
    </div>

    <p v-else class="m-0 text-xs text-atb-muted">
      {{ t('settings.hotkey.blacklistEmpty') }}
    </p>

    <p v-if="resolvedFeedback" class="m-0 text-xs text-atb-muted">
      {{ resolvedFeedback }}
    </p>
  </div>
</template>
