<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import UiButton from '@/components/ui/UiButton.vue'
import UiSelect, { type UiSelectOption } from '@/components/ui/UiSelect.vue'
import type {
  Character,
  CharacterBaseStatKey,
  DebugModifyParticipantStatsResult,
  DebugParticipantStatField,
} from '@/domain/battle/types'
import { useBattleStore } from '@/store/battleStore'

import { useI18n } from '../useI18n'

type Step = 'selectParticipant' | 'editStats'

interface StatFieldConfig {
  field: DebugParticipantStatField
  labelKey: string
  group: 'runtime' | 'baseStats'
  min?: number
  max?: number
  step?: number
}

const BASE_STATS_PREFIX = 'baseStats.'

const STAT_FIELD_CONFIGS: StatFieldConfig[] = [
  {
    field: 'position',
    labelKey: 'debugStatModifier.fields.position',
    group: 'runtime',
    min: 0,
    max: 1000,
    step: 1,
  },
  {
    field: 'size',
    labelKey: 'debugStatModifier.fields.size',
    group: 'runtime',
    min: 1,
    max: 500,
    step: 1,
  },
  {
    field: 'targetRange',
    labelKey: 'debugStatModifier.fields.targetRange',
    group: 'runtime',
    min: 0,
    max: 1000,
    step: 1,
  },
  {
    field: 'baseStats.maxHP',
    labelKey: 'debugStatModifier.fields.baseStats.maxHP',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.maxMP',
    labelKey: 'debugStatModifier.fields.baseStats.maxMP',
    group: 'baseStats',
    min: 0,
    step: 1,
  },
  {
    field: 'baseStats.SPD',
    labelKey: 'debugStatModifier.fields.baseStats.SPD',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.ATK',
    labelKey: 'debugStatModifier.fields.baseStats.ATK',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.DEF',
    labelKey: 'debugStatModifier.fields.baseStats.DEF',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.AGI',
    labelKey: 'debugStatModifier.fields.baseStats.AGI',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.HIT',
    labelKey: 'debugStatModifier.fields.baseStats.HIT',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.reach',
    labelKey: 'debugStatModifier.fields.baseStats.reach',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.moveSpeed',
    labelKey: 'debugStatModifier.fields.baseStats.moveSpeed',
    group: 'baseStats',
    min: 1,
    step: 1,
  },
  {
    field: 'baseStats.defenseEfficiency',
    labelKey: 'debugStatModifier.fields.baseStats.defenseEfficiency',
    group: 'baseStats',
    min: 0,
    step: 0.1,
  },
]

const emit = defineEmits<{
  (event: 'close'): void
}>()

const battleStore = useBattleStore()
const { participants } = storeToRefs(battleStore)
const { t } = useI18n()

const step = ref<Step>('selectParticipant')
const selectedParticipantId = ref<number | null>(null)
const result = ref<DebugModifyParticipantStatsResult | null>(null)
const formValues = ref<Partial<Record<DebugParticipantStatField, number>>>({})

const participantOptions = computed<UiSelectOption[]>(() => {
  return participants.value.map((participant: Character) => ({
    value: participant.id,
    label: `${participant.name} (#${participant.id}) · ${t(`role.${participant.role}`)}`,
  }))
})

const selectedParticipant = computed<Character | null>(() => {
  if (selectedParticipantId.value === null) {
    return null
  }

  return participants.value.find((participant) => participant.id === selectedParticipantId.value) ?? null
})

const selectedParticipantLabel = computed(() => {
  const option = participantOptions.value.find((item) => item.value === selectedParticipantId.value)
  return option?.label ?? t('common.none')
})

const runtimeFieldConfigs = computed(() => STAT_FIELD_CONFIGS.filter((config) => config.group === 'runtime'))
const baseStatFieldConfigs = computed(() => STAT_FIELD_CONFIGS.filter((config) => config.group === 'baseStats'))

const resultClassName = computed(() => {
  if (!result.value) {
    return ''
  }

  return result.value.success
    ? 'battle-debug-stat-modifier__result--success'
    : 'battle-debug-stat-modifier__result--error'
})

const resultMessage = computed(() => {
  if (!result.value) {
    return ''
  }

  if (result.value.success) {
    return t('debugStatModifier.result.success', {
      participant: result.value.participantName ?? t('common.unknown'),
      count: result.value.applied.length,
    })
  }

  switch (result.value.reason) {
    case 'engine_unavailable':
      return t('debugStatModifier.result.failure.engineUnavailable')
    case 'battle_not_running':
      return t('debugStatModifier.result.failure.battleNotRunning')
    case 'invalid_participant':
      return t('debugStatModifier.result.failure.invalidParticipant')
    case 'empty_updates':
      return t('debugStatModifier.result.failure.emptyUpdates')
    case 'invalid_field':
      return t('debugStatModifier.result.failure.invalidField')
    case 'invalid_value':
      return t('debugStatModifier.result.failure.invalidValue')
    default:
      return t('debugStatModifier.result.failure.applyFailed')
  }
})

const overlapResolutionMessage = computed(() => {
  if (!result.value?.success || !result.value.overlapResolution?.triggered) {
    return ''
  }

  return t('debugStatModifier.result.overlapResolved', {
    from: result.value.overlapResolution.requestedPosition,
    to: result.value.overlapResolution.resolvedPosition,
  })
})

const appliedSummary = computed(() => {
  if (!result.value?.success || result.value.applied.length === 0) {
    return ''
  }

  return result.value.applied
    .map((entry) => {
      return `${t(resolveFieldLabelKey(entry.field))}: ${entry.previousValue} -> ${entry.nextValue}`
    })
    .join('；')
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
  selectedParticipant,
  (nextParticipant) => {
    if (!nextParticipant || step.value !== 'editStats') {
      return
    }

    syncFormFromParticipant(nextParticipant)
  },
)

function resolveFieldLabelKey(field: DebugParticipantStatField): string {
  return `debugStatModifier.fields.${field}`
}

function resolveFieldValue(participant: Character, field: DebugParticipantStatField): number {
  if (field === 'position' || field === 'size' || field === 'targetRange') {
    return participant[field]
  }

  const baseStatKey = field.slice(BASE_STATS_PREFIX.length) as CharacterBaseStatKey
  return participant.baseStats[baseStatKey]
}

function syncFormFromParticipant(participant: Character): void {
  const nextValues: Partial<Record<DebugParticipantStatField, number>> = {}

  for (const config of STAT_FIELD_CONFIGS) {
    nextValues[config.field] = resolveFieldValue(participant, config.field)
  }

  formValues.value = nextValues
}

function handleClose(): void {
  emit('close')
}

function handleParticipantChange(nextValue: string | number | boolean | null): void {
  if (typeof nextValue !== 'number') {
    return
  }

  selectedParticipantId.value = nextValue

  if (step.value === 'editStats' && selectedParticipant.value) {
    syncFormFromParticipant(selectedParticipant.value)
  }

  result.value = null
}

function handleEnterEditStep(): void {
  if (!selectedParticipant.value) {
    return
  }

  step.value = 'editStats'
  syncFormFromParticipant(selectedParticipant.value)
  result.value = null
}

function handleBackToParticipantStep(): void {
  step.value = 'selectParticipant'
  result.value = null
}

function collectUpdates(): DebugModifyParticipantStatsResult | null {
  if (selectedParticipantId.value === null || !selectedParticipant.value) {
    return {
      success: false,
      participantId: selectedParticipantId.value ?? -1,
      reason: 'invalid_participant',
      applied: [],
    }
  }

  const updates = STAT_FIELD_CONFIGS
    .map((config) => {
      const rawValue = Number(formValues.value[config.field])

      if (!Number.isFinite(rawValue)) {
        return {
          field: config.field,
          value: Number.NaN,
        }
      }

      return {
        field: config.field,
        value: rawValue,
      }
    })
    .filter((entry) => {
      if (!Number.isFinite(entry.value)) {
        return true
      }

      return resolveFieldValue(selectedParticipant.value as Character, entry.field) !== entry.value
    })

  return battleStore.modifyDebugParticipantStats({
    participantId: selectedParticipantId.value,
    updates,
  })
}

function handleApply(): void {
  result.value = collectUpdates()

  if (!result.value?.success || !selectedParticipant.value) {
    return
  }

  syncFormFromParticipant(selectedParticipant.value)
}
</script>

<template>
  <div class="battle-debug-stat-modifier">
    <header class="battle-debug-stat-modifier__header">
      <div class="battle-debug-stat-modifier__header-copy">
        <h3>{{ t('debugStatModifier.title') }}</h3>
        <p>{{ t('debugStatModifier.headerHint') }}</p>
      </div>
      <UiButton variant="ghost" size="sm" @click="handleClose">{{ t('settings.close') }}</UiButton>
    </header>

    <section v-if="step === 'selectParticipant'" class="battle-debug-stat-modifier__step battle-debug-stat-modifier__step--select">
      <h4>{{ t('debugStatModifier.stepSelectTitle') }}</h4>

      <label class="battle-debug-stat-modifier__field">
        <span>{{ t('debugStatModifier.targetParticipantLabel') }}</span>
        <UiSelect
          :model-value="selectedParticipantId"
          :options="participantOptions"
          @update:model-value="handleParticipantChange"
        />
      </label>

      <p class="battle-debug-stat-modifier__hint">
        {{ t('debugStatModifier.selectedParticipant', { participant: selectedParticipantLabel }) }}
      </p>

      <footer class="battle-debug-stat-modifier__actions">
        <UiButton @click="handleEnterEditStep">{{ t('debugStatModifier.enterEditAction') }}</UiButton>
      </footer>
    </section>

    <section v-else class="battle-debug-stat-modifier__step battle-debug-stat-modifier__step--edit">
      <div class="battle-debug-stat-modifier__toolbar">
        <label class="battle-debug-stat-modifier__field">
          <span>{{ t('debugStatModifier.targetParticipantLabel') }}</span>
          <UiSelect
            :model-value="selectedParticipantId"
            :options="participantOptions"
            @update:model-value="handleParticipantChange"
          />
        </label>

        <UiButton variant="ghost" @click="handleBackToParticipantStep">
          {{ t('debugStatModifier.backToParticipantStep') }}
        </UiButton>
      </div>

      <p class="battle-debug-stat-modifier__hint">
        {{ t('debugStatModifier.selectedParticipant', { participant: selectedParticipantLabel }) }}
      </p>

      <section class="battle-debug-stat-modifier__group">
        <h4>{{ t('debugStatModifier.group.runtime') }}</h4>

        <div class="battle-debug-stat-modifier__field-grid">
          <label
            v-for="config in runtimeFieldConfigs"
            :key="config.field"
            class="battle-debug-stat-modifier__field"
          >
            <span>{{ t(config.labelKey) }}</span>
            <input
              v-model.number="formValues[config.field]"
              type="number"
              :min="config.min"
              :max="config.max"
              :step="config.step ?? 1"
            />
          </label>
        </div>
      </section>

      <section class="battle-debug-stat-modifier__group">
        <h4>{{ t('debugStatModifier.group.baseStats') }}</h4>

        <div class="battle-debug-stat-modifier__field-grid">
          <label
            v-for="config in baseStatFieldConfigs"
            :key="config.field"
            class="battle-debug-stat-modifier__field"
          >
            <span>{{ t(config.labelKey) }}</span>
            <input
              v-model.number="formValues[config.field]"
              type="number"
              :min="config.min"
              :max="config.max"
              :step="config.step ?? 1"
            />
          </label>
        </div>
      </section>

      <footer class="battle-debug-stat-modifier__actions">
        <UiButton @click="handleApply">{{ t('debugStatModifier.applyAction') }}</UiButton>
      </footer>

      <p v-if="resultMessage" class="battle-debug-stat-modifier__result" :class="resultClassName">
        {{ resultMessage }}
      </p>
      <p v-if="overlapResolutionMessage" class="battle-debug-stat-modifier__hint">
        {{ overlapResolutionMessage }}
      </p>
      <p v-if="appliedSummary" class="battle-debug-stat-modifier__hint">
        {{ appliedSummary }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.battle-debug-stat-modifier {
  min-height: 0;
  height: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.battle-debug-stat-modifier__header {
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--atb-border-color);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.battle-debug-stat-modifier__header-copy {
  display: grid;
  gap: 4px;
}

.battle-debug-stat-modifier__header-copy h3 {
  margin: 0;
}

.battle-debug-stat-modifier__header-copy p {
  margin: 0;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-stat-modifier__step {
  min-height: 0;
  padding: 12px 14px 14px;
  display: grid;
  gap: 10px;
  align-content: start;
}

.battle-debug-stat-modifier__step--edit {
  overflow: auto;
}

.battle-debug-stat-modifier__step h4 {
  margin: 0;
}

.battle-debug-stat-modifier__toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto;
  gap: 10px;
  align-items: end;
}

.battle-debug-stat-modifier__group {
  border: 1px solid var(--atb-border-color);
  background: var(--atb-panel-bg);
  padding: 10px;
  display: grid;
  gap: 10px;
}

.battle-debug-stat-modifier__field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 8px;
}

.battle-debug-stat-modifier__field {
  display: grid;
  gap: 4px;
}

.battle-debug-stat-modifier__field span {
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-debug-stat-modifier__field input {
  min-height: 34px;
  padding: 6px 10px;
  border-radius: var(--atb-select-radius);
  border: 1px solid var(--atb-select-border);
  background: var(--atb-select-bg);
  color: var(--atb-select-color);
  font-size: var(--atb-font-size);
}

.battle-debug-stat-modifier__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.battle-debug-stat-modifier__hint,
.battle-debug-stat-modifier__result {
  margin: 0;
  font-size: 12px;
}

.battle-debug-stat-modifier__hint {
  color: var(--atb-text-muted);
}

.battle-debug-stat-modifier__result--success {
  color: #5fbf8f;
}

.battle-debug-stat-modifier__result--error {
  color: #e48787;
}
</style>
