<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'

import UiButton from '@/components/ui/UiButton.vue'
import UiSelect, { type UiSelectOption } from '@/components/ui/UiSelect.vue'
import { getAllStatusEffectIds, getStatusEffectById } from '@/data/registry'
import type {
  DebugApplyStatusResult,
  Character,
  StatusEffect,
} from '@/domain/battle/types'
import { useBattleStore } from '@/store/battleStore'

import { useI18n } from '../useI18n'

type Step = 'select' | 'apply'

interface DebugStatusTemplateCard {
  id: string
  name: string
  visible: boolean
  tags: string[]
}

const emit = defineEmits<{
  (event: 'close'): void
}>()

const battleStore = useBattleStore()
const { participants } = storeToRefs(battleStore)
const { t } = useI18n()

const searchInputId = 'battle-debug-status-applier-search'
const step = ref<Step>('select')
const searchKeyword = ref('')
const selectedStatusId = ref<string | null>(null)
const durationInput = ref<number>(1)
const stacksInput = ref<number>(1)
const selectedParticipantId = ref<number | null>(null)
const applyResult = ref<DebugApplyStatusResult | null>(null)

const statusTemplateCards = computed<DebugStatusTemplateCard[]>(() => {
  const allStatusEffectIds = getAllStatusEffectIds()

  const cards = allStatusEffectIds.map((statusId) => {
    const template = getStatusEffectById(statusId)

    return {
      id: statusId,
      name: template?.name ?? t('common.unknown'),
      visible: template?.visible ?? true,
      tags: template?.tags ?? [],
    }
  })

  return cards.sort((left, right) => left.id.localeCompare(right.id))
})

const normalizedSearchKeyword = computed(() => searchKeyword.value.trim().toLowerCase())

const filteredStatusTemplateCards = computed<DebugStatusTemplateCard[]>(() => {
  if (!normalizedSearchKeyword.value) {
    return statusTemplateCards.value
  }

  return statusTemplateCards.value.filter((statusCard) => {
    const searchableText = `${statusCard.name} ${statusCard.id}`.toLowerCase()
    return searchableText.includes(normalizedSearchKeyword.value)
  })
})

const totalStatusCount = computed(() => statusTemplateCards.value.length)
const matchedStatusCount = computed(() => filteredStatusTemplateCards.value.length)

const selectedTemplate = computed<StatusEffect | null>(() => {
  if (!selectedStatusId.value) {
    return null
  }

  return getStatusEffectById(selectedStatusId.value)
})

const statusDurationTypeLabel = computed(() => {
  if (!selectedTemplate.value) {
    return ''
  }

  return t(`debugStatusApplier.durationType.${selectedTemplate.value.durationType}`)
})

const maxStacks = computed(() => {
  if (!selectedTemplate.value) {
    return 1
  }

  const rawMaxStacks = selectedTemplate.value.stacking?.maxStacks

  if (typeof rawMaxStacks !== 'number' || !Number.isFinite(rawMaxStacks)) {
    return 1
  }

  return Math.max(1, Math.floor(rawMaxStacks))
})

const showStacksField = computed(() => maxStacks.value > 1)

const participantOptions = computed<UiSelectOption[]>(() => {
  return participants.value.map((participant: Character) => ({
    value: participant.id,
    label: `${participant.name} (#${participant.id}) · ${t(`role.${participant.role}`)}`,
  }))
})

const selectedParticipantLabel = computed(() => {
  const targetOption = participantOptions.value.find((option) => option.value === selectedParticipantId.value)
  return targetOption?.label ?? t('common.none')
})

function ensureSelectedParticipant(): void {
  if (selectedParticipantId.value !== null) {
    return
  }

  const fallbackParticipantId = participantOptions.value[0]?.value

  selectedParticipantId.value =
    typeof fallbackParticipantId === 'number'
      ? fallbackParticipantId
      : null
}

const resultMessage = computed(() => {
  if (!applyResult.value) {
    return ''
  }

  if (applyResult.value.success) {
    return t('debugStatusApplier.result.success', {
      target: applyResult.value.participantName ?? t('common.unknown'),
      status: applyResult.value.statusEffectName ?? applyResult.value.statusEffectId ?? t('common.unknown'),
      duration: applyResult.value.finalDuration ?? 0,
      stacks: applyResult.value.finalStacks ?? 1,
    })
  }

  switch (applyResult.value.reason) {
    case 'engine_unavailable':
      return t('debugStatusApplier.result.failure.engineUnavailable')
    case 'battle_not_running':
      return t('debugStatusApplier.result.failure.battleNotRunning')
    case 'invalid_status_effect':
      return t('debugStatusApplier.result.failure.invalidStatusEffect')
    case 'invalid_participant':
      return t('debugStatusApplier.result.failure.invalidParticipant')
    case 'invalid_duration':
      return t('debugStatusApplier.result.failure.invalidDuration')
    case 'invalid_stacks':
      return t('debugStatusApplier.result.failure.invalidStacks')
    case 'immune':
      return t('debugStatusApplier.result.failure.immune')
    default:
      return t('debugStatusApplier.result.failure.applyFailed')
  }
})

const resultClassName = computed(() => {
  if (!applyResult.value) {
    return ''
  }

  return applyResult.value.success
    ? 'battle-debug-status-applier__result--success'
    : 'battle-debug-status-applier__result--error'
})

function clampDuration(value: number): number {
  if (!Number.isFinite(value)) {
    return 1
  }

  return Math.min(9999, Math.max(1, Math.floor(value)))
}

function clampStacks(value: number, max: number): number {
  if (!Number.isFinite(value)) {
    return 1
  }

  return Math.min(max, Math.max(1, Math.floor(value)))
}

function resetApplyStepInputs(): void {
  if (selectedTemplate.value) {
    durationInput.value = clampDuration(selectedTemplate.value.duration)
  } else {
    durationInput.value = 1
  }

  stacksInput.value = 1
  ensureSelectedParticipant()
}

function handleClose(): void {
  emit('close')
}

function handleStatusCardClick(statusId: string): void {
  selectedStatusId.value = statusId

  if (!selectedTemplate.value) {
    return
  }

  resetApplyStepInputs()
  applyResult.value = null
  step.value = 'apply'
}

function handleParticipantChange(nextValue: string | number | boolean | null): void {
  if (typeof nextValue === 'number') {
    selectedParticipantId.value = nextValue
  }
}

function backToSelectStep(): void {
  resetApplyStepInputs()
  applyResult.value = null
  step.value = 'select'
}

function applyDebugStatus(): void {
  if (!selectedTemplate.value) {
    return
  }

  durationInput.value = clampDuration(durationInput.value)

  if (showStacksField.value) {
    stacksInput.value = clampStacks(stacksInput.value, maxStacks.value)
  }

  if (selectedParticipantId.value === null) {
    applyResult.value = {
      success: false,
      statusEffectId: selectedTemplate.value.id,
      participantId: -1,
      reason: 'invalid_participant',
    }
    return
  }

  applyResult.value = battleStore.applyDebugStatus({
    statusEffectId: selectedTemplate.value.id,
    duration: durationInput.value,
    stacks: showStacksField.value ? stacksInput.value : undefined,
    participantId: selectedParticipantId.value,
  })
}
</script>

<template>
  <div class="battle-debug-status-applier">
    <header class="battle-debug-status-applier__header">
      <div class="battle-debug-status-applier__header-copy">
        <h3>{{ t('debugStatusApplier.title') }}</h3>
        <p>{{ t('debugStatusApplier.headerHint') }}</p>
      </div>
      <UiButton variant="ghost" size="sm" @click="handleClose">{{ t('settings.close') }}</UiButton>
    </header>

    <section v-if="step === 'select'" class="battle-debug-status-applier__step battle-debug-status-applier__step--select">
      <label class="battle-debug-status-applier__search-label" :for="searchInputId">
        {{ t('debugStatusApplier.searchLabel') }}
      </label>
      <input
        :id="searchInputId"
        v-model="searchKeyword"
        class="battle-debug-status-applier__search-input"
        type="search"
        :placeholder="t('debugStatusApplier.searchPlaceholder')"
      />

      <div class="battle-debug-status-applier__grid-scroll">
        <div class="battle-debug-status-applier__grid-summary">
          <p>{{ t('debugStatusApplier.gridSummary', { matched: matchedStatusCount, total: totalStatusCount }) }}</p>
          <p>{{ t('debugStatusApplier.gridHint') }}</p>
        </div>

        <p v-if="matchedStatusCount === 0" class="battle-debug-status-applier__grid-empty">
          {{ t('debugStatusApplier.searchEmpty') }}
        </p>

        <div v-else class="battle-debug-status-applier__grid">
          <button
            v-for="statusCard in filteredStatusTemplateCards"
            :key="statusCard.id"
            class="battle-debug-status-applier__status-card"
            :class="[
              {
                'battle-debug-status-applier__status-card--selected': selectedStatusId === statusCard.id,
                'battle-debug-status-applier__status-card--hidden': !statusCard.visible,
              },
            ]"
            type="button"
            @click="handleStatusCardClick(statusCard.id)"
          >
            <span class="battle-debug-status-applier__status-name">{{ statusCard.name }}</span>
            <span class="battle-debug-status-applier__status-id">
              {{ statusCard.id }}
              <template v-if="!statusCard.visible"> · {{ t('debugStatusApplier.hiddenStatusTag') }}</template>
            </span>
          </button>
        </div>
      </div>
    </section>

    <section v-else class="battle-debug-status-applier__step battle-debug-status-applier__step--apply">
      <h4>{{ t('debugStatusApplier.stepApplyTitle') }}</h4>
      <p class="battle-debug-status-applier__hint">
        {{ t('debugStatusApplier.selectedStatus', { statusId: selectedTemplate?.id ?? '', statusName: selectedTemplate?.name ?? '' }) }}
      </p>

      <label class="battle-debug-status-applier__field">
        <span>{{ t('debugStatusApplier.durationLabel') }}</span>
        <input
          v-model.number="durationInput"
          type="number"
          min="1"
          max="9999"
        />
      </label>

      <p class="battle-debug-status-applier__duration-type">
        {{ t('debugStatusApplier.durationTypeLabel') }}：{{ statusDurationTypeLabel }}
      </p>

      <label class="battle-debug-status-applier__field">
        <span>{{ t('debugStatusApplier.targetParticipantLabel') }}</span>
        <UiSelect
          :model-value="selectedParticipantId"
          :options="participantOptions"
          @update:model-value="handleParticipantChange"
        />
      </label>
      <p class="battle-debug-status-applier__hint">{{ t('debugStatusApplier.selectedParticipant', { participant: selectedParticipantLabel }) }}</p>

      <label v-if="showStacksField" class="battle-debug-status-applier__field">
        <span>{{ t('debugStatusApplier.stacksLabel', { max: maxStacks }) }}</span>
        <input
          v-model.number="stacksInput"
          type="number"
          min="1"
          :max="maxStacks"
        />
      </label>

      <footer class="battle-debug-status-applier__actions">
        <UiButton variant="ghost" @click="backToSelectStep">
          {{ t('debugStatusApplier.backStep') }}
        </UiButton>
        <UiButton @click="applyDebugStatus">
          {{ t('debugStatusApplier.applyAction') }}
        </UiButton>
      </footer>

      <p v-if="resultMessage" class="battle-debug-status-applier__result" :class="resultClassName">
        {{ resultMessage }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.battle-debug-status-applier {
  min-height: 0;
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.battle-debug-status-applier__header {
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--atb-border-color);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.battle-debug-status-applier__header-copy {
  display: grid;
  gap: 4px;
}

.battle-debug-status-applier__header-copy h3 {
  margin: 0;
}

.battle-debug-status-applier__header-copy p {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__step {
  min-height: 0;
}

.battle-debug-status-applier__step--select {
  padding: 12px 14px 14px;
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 8px;
}

.battle-debug-status-applier__search-label {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__search-input {
  min-height: 36px;
  padding: 6px 10px;
  border-radius: var(--atb-select-radius);
  border: 1px solid var(--atb-select-border);
  background: var(--atb-select-bg);
  color: var(--atb-select-color);
  font-size: var(--atb-font-size);
}

.battle-debug-status-applier__search-input:focus {
  outline: none;
  border-color: var(--atb-focus-color);
  box-shadow: 0 0 0 1px var(--atb-focus-color);
}

.battle-debug-status-applier__grid-scroll {
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--atb-border-color);
  border-radius: 0;
  background: var(--atb-panel-bg);
}

.battle-debug-status-applier__grid-summary {
  position: sticky;
  top: 0;
  z-index: 2;
  padding: 8px 10px;
  border-bottom: 1px solid var(--atb-border-color);
  background: var(--atb-panel-bg);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.battle-debug-status-applier__grid-summary p {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__grid-empty {
  margin: 0;
  padding: 16px 10px;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__grid {
  padding: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 8px;
}

.battle-debug-status-applier__status-card {
  padding: 8px 10px;
  border: 1px solid var(--atb-border-color);
  border-radius: 0;
  background: var(--atb-select-bg);
  color: var(--atb-select-color);
  text-align: left;
  display: grid;
  gap: 4px;
  min-height: 64px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.battle-debug-status-applier__status-card:hover {
  border-color: var(--atb-focus-color);
  background: color-mix(in srgb, var(--atb-focus-color) 12%, var(--atb-select-bg));
}

.battle-debug-status-applier__status-card--selected {
  border-color: var(--atb-focus-color);
  background: color-mix(in srgb, var(--atb-focus-color) 18%, var(--atb-select-bg));
}

.battle-debug-status-applier__status-card--hidden {
  font-style: italic;
}

.battle-debug-status-applier__status-name {
  font-size: 13px;
  font-weight: 600;
}

.battle-debug-status-applier__status-id {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__step--apply {
  padding: 12px 14px 14px;
  display: grid;
  gap: 10px;
  align-content: start;
  overflow: auto;
}

.battle-debug-status-applier__step--apply h4 {
  margin: 0;
}

.battle-debug-status-applier__hint,
.battle-debug-status-applier__duration-type,
.battle-debug-status-applier__result {
  margin: 0;
  font-size: 12px;
}

.battle-debug-status-applier__hint,
.battle-debug-status-applier__duration-type {
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__field {
  display: grid;
  gap: 4px;
}

.battle-debug-status-applier__field span {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-applier__field input {
  min-height: 34px;
  padding: 6px 10px;
  border-radius: var(--atb-select-radius);
  border: 1px solid var(--atb-select-border);
  background: var(--atb-select-bg);
  color: var(--atb-select-color);
  font-size: var(--atb-font-size);
}

.battle-debug-status-applier__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.battle-debug-status-applier__result--success {
  color: #5fbf8f;
}

.battle-debug-status-applier__result--error {
  color: #e48787;
}
</style>
