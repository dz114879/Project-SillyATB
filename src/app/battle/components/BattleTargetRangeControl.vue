<script setup lang="ts">
import { computed } from 'vue'

import { useI18n } from '../useI18n'

const props = withDefaults(defineProps<{
  value: number
  min: number
  max: number
  step: number
  disabled: boolean
  sliderId: string
  layout?: 'panel' | 'overlay'
}>(), {
  layout: 'panel',
})

const emit = defineEmits<{
  (event: 'update:value', value: number): void
}>()

const { t } = useI18n()

const mergedValueLabel = computed(() => {
  return t('distance.allyTargetRangeValue', { value: props.value.toFixed(0) })
})

function handleInput(event: Event): void {
  const target = event.target

  if (!(target instanceof HTMLInputElement)) {
    return
  }

  const nextValue = Number(target.value)

  if (!Number.isFinite(nextValue)) {
    return
  }

  emit('update:value', nextValue)
}
</script>

<template>
  <section class="battle-target-range" :class="`battle-target-range--${layout}`">
    <template v-if="layout === 'panel'">
      <div class="battle-target-range__header">
        <label :for="sliderId">{{ t('distance.targetRangeControl') }}</label>
        <strong>{{ t('distance.targetRangeValue', { value: props.value.toFixed(0) }) }}</strong>
      </div>

      <input
        :id="sliderId"
        type="range"
        :min="min"
        :max="max"
        :step="step"
        :value="value"
        :disabled="disabled"
        @input="handleInput"
      >
    </template>

    <template v-else>
      <input
        :id="sliderId"
        type="range"
        :min="min"
        :max="max"
        :step="step"
        :value="value"
        :disabled="disabled"
        @input="handleInput"
      >
      <p class="battle-target-range__overlay-label">{{ mergedValueLabel }}</p>
    </template>
  </section>
</template>

<style scoped>
.battle-target-range {
  display: grid;
  gap: 8px;
}

.battle-target-range--panel {
  padding: 10px 12px;
  border: 1px solid var(--atb-border-color);
  border-radius: 12px;
  background: var(--atb-panel-bg);
}

.battle-target-range--overlay {
  gap: 5px;
}

.battle-target-range__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.battle-target-range input[type='range'] {
  width: 100%;
  margin: 0;
  accent-color: var(--atb-focus-color);
}

.battle-target-range__overlay-label {
  margin: 0;
  text-align: center;
  font-size: 11px;
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.9);
}
</style>
