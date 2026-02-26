<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import UiButton from '@/components/ui/UiButton.vue'
import UiSelect, { type UiSelectOption } from '@/components/ui/UiSelect.vue'
import type {
  Character,
  DebugEditParticipantStatusResult,
  DebugQueryParticipantStatusesResult,
  DebugStatusEditorEntry,
} from '@/domain/battle/types'
import { useBattleStore } from '@/store/battleStore'

import { useI18n } from '../useI18n'

type Step = 'selectParticipant' | 'editStatus'

const emit = defineEmits<{
  (event: 'close'): void
}>()

const battleStore = useBattleStore()
const { participants } = storeToRefs(battleStore)
const { t } = useI18n()

const step = ref<Step>('selectParticipant')
const selectedParticipantId = ref<number | null>(null)
const selectedStatusEffectId = ref<string | null>(null)
const durationInput = ref(0)
const stacksInput = ref(1)

const queryResult = ref<DebugQueryParticipantStatusesResult | null>(null)
const editResult = ref<DebugEditParticipantStatusResult | null>(null)

const participantOptions = computed<UiSelectOption[]>(() => {
  return participants.value.map((participant: Character) => ({
    value: participant.id,
    label: `${participant.name} (#${participant.id}) · ${t(`role.${participant.role}`)}`,
  }))
})

const selectedParticipantLabel = computed(() => {
  const option = participantOptions.value.find((item) => item.value === selectedParticipantId.value)
  return option?.label ?? t('common.none')
})

const availableStatuses = computed<DebugStatusEditorEntry[]>(() => {
  if (!queryResult.value?.success) {
    return []
  }

  return queryResult.value.statuses
})

const selectedStatus = computed<DebugStatusEditorEntry | null>(() => {
  if (!selectedStatusEffectId.value) {
    return null
  }

  return availableStatuses.value.find((status) => status.statusEffectId === selectedStatusEffectId.value) ?? null
})

const maxStacks = computed(() => selectedStatus.value?.maxStacks ?? 1)
const showStacksField = computed(() => maxStacks.value > 1)

const queryFailureMessage = computed(() => {
  if (!queryResult.value || queryResult.value.success) {
    return ''
  }

  switch (queryResult.value.reason) {
    case 'engine_unavailable':
      return t('debugStatusEditor.queryFailure.engineUnavailable')
    case 'battle_not_running':
      return t('debugStatusEditor.queryFailure.battleNotRunning')
    case 'invalid_participant':
      return t('debugStatusEditor.queryFailure.invalidParticipant')
    default:
      return t('debugStatusEditor.queryFailure.unknown')
  }
})

const resultMessage = computed(() => {
  if (!editResult.value) {
    return ''
  }

  if (editResult.value.success) {
    if (editResult.value.ended) {
      return t('debugStatusEditor.result.successEnded', {
        participant: editResult.value.participantName ?? t('common.unknown'),
        status: editResult.value.statusEffectName ?? editResult.value.statusEffectId,
      })
    }

    return t('debugStatusEditor.result.successUpdated', {
      participant: editResult.value.participantName ?? t('common.unknown'),
      status: editResult.value.statusEffectName ?? editResult.value.statusEffectId,
      duration: editResult.value.finalDuration ?? 0,
      stacks: editResult.value.finalStacks ?? 1,
    })
  }

  switch (editResult.value.reason) {
    case 'engine_unavailable':
      return t('debugStatusEditor.result.failure.engineUnavailable')
    case 'battle_not_running':
      return t('debugStatusEditor.result.failure.battleNotRunning')
    case 'invalid_participant':
      return t('debugStatusEditor.result.failure.invalidParticipant')
    case 'status_not_found':
      return t('debugStatusEditor.result.failure.statusNotFound')
    case 'invalid_duration':
      return t('debugStatusEditor.result.failure.invalidDuration')
    case 'invalid_stacks':
      return t('debugStatusEditor.result.failure.invalidStacks')
    default:
      return t('debugStatusEditor.result.failure.applyFailed')
  }
})

const resultClassName = computed(() => {
  if (!editResult.value) {
    return ''
  }

  return editResult.value.success
    ? 'battle-debug-status-editor__result--success'
    : 'battle-debug-status-editor__result--error'
})

function ensureSelectedParticipant(): void {
  if (selectedParticipantId.value !== null) {
    const exists = participantOptions.value.some((option) => option.value === selectedParticipantId.value)

    if (exists) {
      return
    }
  }

  const fallbackParticipantId = participantOptions.value[0]?.value
  selectedParticipantId.value = typeof fallbackParticipantId === 'number' ? fallbackParticipantId : null
}

watch(
  participantOptions,
  () => {
    ensureSelectedParticipant()
  },
  { immediate: true },
)

watch(
  selectedStatus,
  (nextStatus) => {
    if (!nextStatus) {
      return
    }

    durationInput.value = clampDuration(nextStatus.duration)
    stacksInput.value = clampStacks(nextStatus.stacks, nextStatus.maxStacks)
  },
  { immediate: true },
)

function clampDuration(rawValue: number): number {
  if (!Number.isFinite(rawValue)) {
    return 0
  }

  return Math.min(9999, Math.max(0, Math.floor(rawValue)))
}

function clampStacks(rawValue: number, max: number): number {
  if (!Number.isFinite(rawValue)) {
    return 1
  }

  return Math.min(max, Math.max(1, Math.floor(rawValue)))
}

function handleClose(): void {
  emit('close')
}

function handleParticipantChange(nextValue: string | number | boolean | null): void {
  if (typeof nextValue !== 'number') {
    return
  }

  selectedParticipantId.value = nextValue

  if (step.value === 'editStatus') {
    editResult.value = null
    queryStatuses()
  }
}

function queryStatuses(): void {
  if (selectedParticipantId.value === null) {
    queryResult.value = null
    selectedStatusEffectId.value = null
    return
  }

  queryResult.value = battleStore.queryDebugParticipantStatuses(selectedParticipantId.value)

  if (!queryResult.value.success) {
    selectedStatusEffectId.value = null
    return
  }

  const statuses = queryResult.value.statuses

  if (statuses.length === 0) {
    selectedStatusEffectId.value = null
    return
  }

  const currentExists = statuses.some((status) => status.statusEffectId === selectedStatusEffectId.value)

  if (!currentExists) {
    selectedStatusEffectId.value = statuses[0].statusEffectId
  }
}

function handleEnterEditStep(): void {
  if (selectedParticipantId.value === null) {
    return
  }

  step.value = 'editStatus'
  queryStatuses()
  editResult.value = null
}

function handleBackToParticipantStep(): void {
  step.value = 'selectParticipant'
  queryResult.value = null
  selectedStatusEffectId.value = null
  editResult.value = null
}

function handleSelectStatus(statusEffectId: string): void {
  selectedStatusEffectId.value = statusEffectId
  editResult.value = null
}

function applyEdit(duration: number): void {
  if (selectedParticipantId.value === null || !selectedStatus.value) {
    return
  }

  durationInput.value = clampDuration(duration)

  if (showStacksField.value) {
    stacksInput.value = clampStacks(stacksInput.value, maxStacks.value)
  }

  editResult.value = battleStore.editDebugParticipantStatus({
    participantId: selectedParticipantId.value,
    statusEffectId: selectedStatus.value.statusEffectId,
    duration: durationInput.value,
    stacks: showStacksField.value ? stacksInput.value : undefined,
  })

  queryStatuses()
}

function handleSaveEdit(): void {
  applyEdit(durationInput.value)
}

function handleEndNow(): void {
  applyEdit(0)
}
</script>

<template>
  <div class="battle-debug-status-editor">
    <header class="battle-debug-status-editor__header">
      <div class="battle-debug-status-editor__header-copy">
        <h3>{{ t('debugStatusEditor.title') }}</h3>
        <p>{{ t('debugStatusEditor.headerHint') }}</p>
      </div>
      <UiButton variant="ghost" size="sm" @click="handleClose">{{ t('settings.close') }}</UiButton>
    </header>

    <section v-if="step === 'selectParticipant'" class="battle-debug-status-editor__step battle-debug-status-editor__step--select">
      <h4>{{ t('debugStatusEditor.stepSelectTitle') }}</h4>

      <label class="battle-debug-status-editor__field">
        <span>{{ t('debugStatusEditor.targetParticipantLabel') }}</span>
        <UiSelect
          :model-value="selectedParticipantId"
          :options="participantOptions"
          @update:model-value="handleParticipantChange"
        />
      </label>

      <p class="battle-debug-status-editor__hint">
        {{ t('debugStatusEditor.selectedParticipant', { participant: selectedParticipantLabel }) }}
      </p>

      <footer class="battle-debug-status-editor__actions">
        <UiButton @click="handleEnterEditStep">{{ t('debugStatusEditor.loadAction') }}</UiButton>
      </footer>
    </section>

    <section v-else class="battle-debug-status-editor__step battle-debug-status-editor__step--edit">
      <div class="battle-debug-status-editor__toolbar">
        <label class="battle-debug-status-editor__field">
          <span>{{ t('debugStatusEditor.targetParticipantLabel') }}</span>
          <UiSelect
            :model-value="selectedParticipantId"
            :options="participantOptions"
            @update:model-value="handleParticipantChange"
          />
        </label>

        <div class="battle-debug-status-editor__toolbar-actions">
          <UiButton variant="ghost" @click="queryStatuses">
            {{ t('debugStatusEditor.refreshAction') }}
          </UiButton>
          <UiButton variant="ghost" @click="handleBackToParticipantStep">
            {{ t('debugStatusEditor.backToParticipantStep') }}
          </UiButton>
        </div>
      </div>

      <p v-if="queryFailureMessage" class="battle-debug-status-editor__result battle-debug-status-editor__result--error">
        {{ queryFailureMessage }}
      </p>

      <template v-else>
        <p class="battle-debug-status-editor__hint">
          {{ t('debugStatusEditor.statusSummary', { count: availableStatuses.length }) }}
        </p>

        <div v-if="availableStatuses.length === 0" class="battle-debug-status-editor__empty">
          {{ t('debugStatusEditor.statusEmpty') }}
        </div>

        <div v-else class="battle-debug-status-editor__content-grid">
          <div class="battle-debug-status-editor__status-list">
            <button
              v-for="status in availableStatuses"
              :key="status.statusEffectId"
              type="button"
              class="battle-debug-status-editor__status-card"
              :class="{
                'battle-debug-status-editor__status-card--selected': selectedStatusEffectId === status.statusEffectId,
              }"
              @click="handleSelectStatus(status.statusEffectId)"
            >
              <span class="battle-debug-status-editor__status-name">{{ status.statusEffectName }}</span>
              <span class="battle-debug-status-editor__status-id">
                {{ status.statusEffectId }}
                <template v-if="!status.visible"> · {{ t('debugStatusEditor.statusHiddenTag') }}</template>
              </span>
              <span class="battle-debug-status-editor__status-meta">
                duration={{ status.duration }} · stacks={{ status.stacks }}/{{ status.maxStacks }}
              </span>
            </button>
          </div>

          <div v-if="selectedStatus" class="battle-debug-status-editor__panel">
            <h4>{{ t('debugStatusEditor.stepEditTitle') }}</h4>
            <p class="battle-debug-status-editor__hint">
              {{
                t('debugStatusEditor.selectedStatus', {
                  statusId: selectedStatus.statusEffectId,
                  statusName: selectedStatus.statusEffectName,
                })
              }}
            </p>
            <p class="battle-debug-status-editor__hint">
              {{ t('debugStatusEditor.durationTypeLabel') }}：{{ t(`debugStatusApplier.durationType.${selectedStatus.durationType}`) }}
            </p>

            <label class="battle-debug-status-editor__field">
              <span>{{ t('debugStatusEditor.durationLabel') }}</span>
              <input
                v-model.number="durationInput"
                type="number"
                min="0"
                max="9999"
              />
            </label>

            <label v-if="showStacksField" class="battle-debug-status-editor__field">
              <span>{{ t('debugStatusEditor.stacksLabel', { max: maxStacks }) }}</span>
              <input
                v-model.number="stacksInput"
                type="number"
                min="1"
                :max="maxStacks"
              />
            </label>

            <footer class="battle-debug-status-editor__actions">
              <UiButton @click="handleSaveEdit">{{ t('debugStatusEditor.saveAction') }}</UiButton>
              <UiButton variant="danger" @click="handleEndNow">{{ t('debugStatusEditor.endNowAction') }}</UiButton>
            </footer>
          </div>

          <div v-else class="battle-debug-status-editor__empty">
            {{ t('debugStatusEditor.statusEmpty') }}
          </div>
        </div>
      </template>

      <p v-if="resultMessage" class="battle-debug-status-editor__result" :class="resultClassName">
        {{ resultMessage }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.battle-debug-status-editor {
  min-height: 0;
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.battle-debug-status-editor__header {
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--atb-border-color);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.battle-debug-status-editor__header-copy {
  display: grid;
  gap: 4px;
}

.battle-debug-status-editor__header-copy h3 {
  margin: 0;
}

.battle-debug-status-editor__header-copy p {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-editor__step {
  min-height: 0;
  padding: 12px 14px 14px;
  display: grid;
  gap: 10px;
  align-content: start;
}

.battle-debug-status-editor__step--edit {
  overflow: auto;
}

.battle-debug-status-editor__step h4 {
  margin: 0;
}

.battle-debug-status-editor__toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto;
  gap: 10px;
  align-items: end;
}

.battle-debug-status-editor__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.battle-debug-status-editor__field {
  display: grid;
  gap: 4px;
}

.battle-debug-status-editor__field span {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-editor__field input {
  min-height: 34px;
  padding: 6px 10px;
  border-radius: var(--atb-select-radius);
  border: 1px solid var(--atb-select-border);
  background: var(--atb-select-bg);
  color: var(--atb-select-color);
  font-size: var(--atb-font-size);
}

.battle-debug-status-editor__hint {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-editor__content-grid {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 320px);
  gap: 10px;
}

.battle-debug-status-editor__status-list {
  min-height: 0;
  max-height: 420px;
  overflow: auto;
  border: 1px solid var(--atb-border-color);
  background: var(--atb-panel-bg);
  display: grid;
  align-content: start;
  gap: 0;
}

.battle-debug-status-editor__status-card {
  border: 0;
  border-bottom: 1px solid var(--atb-border-color);
  border-radius: 0;
  background: transparent;
  color: var(--atb-text-color);
  text-align: left;
  padding: 8px 10px;
  display: grid;
  gap: 4px;
  cursor: pointer;
}

.battle-debug-status-editor__status-card:hover {
  background: color-mix(in srgb, var(--atb-focus-color) 10%, transparent);
}

.battle-debug-status-editor__status-card--selected {
  background: color-mix(in srgb, var(--atb-focus-color) 16%, transparent);
}

.battle-debug-status-editor__status-name {
  font-size: 13px;
  font-weight: 600;
}

.battle-debug-status-editor__status-id,
.battle-debug-status-editor__status-meta {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-status-editor__panel {
  border: 1px solid var(--atb-border-color);
  background: var(--atb-panel-bg);
  padding: 10px;
  display: grid;
  gap: 10px;
  align-content: start;
}

.battle-debug-status-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.battle-debug-status-editor__empty {
  margin: 0;
  min-height: 120px;
  border: 1px dashed var(--atb-border-color);
  display: grid;
  place-items: center;
  color: var(--atb-text-muted);
  font-size: 12px;
}

.battle-debug-status-editor__result {
  margin: 0;
  font-size: 12px;
}

.battle-debug-status-editor__result--success {
  color: #5fbf8f;
}

.battle-debug-status-editor__result--error {
  color: #e48787;
}
</style>
