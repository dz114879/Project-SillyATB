<script setup lang="ts">
import {
  TARGET_RANGE_MAX,
  TARGET_RANGE_MIN,
  TARGET_RANGE_STEP,
} from '@/domain/battle/constants'
import type { BattlePhase } from '@/domain/battle/enums'
import type {
  Character,
  IssueCommandPayload,
  SkillId,
} from '@/domain/battle/types'
import type { BattleEngine } from '@/engine/battleEngine'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import type { CommandPanelUiConfig } from '../../configs/battleUi.config'
import type { UseI18nResult } from '../../useI18n'
import BattleArenaStage from '../BattleArenaStage.vue'
import BattleTopInfo from '../BattleTopInfo.vue'
import CommandPanel from '../CommandPanel.vue'
import type { BattleFieldStateViewModel } from '../../composables/useBattleParticipants'
import type { RuntimeCommandValidator } from '../../composables/skillAvailability'

defineProps<{
  currentTick: number
  phaseLabel: string
  timeScale: number
  allyName: string
  enemyName: string
  resultLabel: string
  fieldState: BattleFieldStateViewModel | null
  allyParticipant: Character | null
  enemyParticipant: Character | null
  engine: BattleEngine | null
  battleDistance: number
  settingsValues: BattleSettingsValueMap
  participants: Character[]
  phase: BattlePhase
  isPaused: boolean
  selectedSkillId: SkillId | null
  selectedTargetId: number | null
  activeCommandFolderId: string
  allyTargetRangeSliderId: string
  allyTargetRange: number
  isCommandPanelVisibleActual: boolean
  isAllyTargetRangeControlDisabled: boolean
  commandPanelConfig: CommandPanelUiConfig
  validateCommand?: RuntimeCommandValidator
  t: UseI18nResult['t']
  showSkillIcons: boolean
}>()

const emit = defineEmits<{
  (event: 'ring-center-click', role: 'ally' | 'enemy'): void
  (event: 'avatar-click', role: 'ally' | 'enemy'): void
  (event: 'update:selected-skill-id', skillId: SkillId | null): void
  (event: 'update:selected-target-id', targetId: number | null): void
  (event: 'update:target-range', nextRange: number): void
  (event: 'issue-command', payload: IssueCommandPayload): void
  (event: 'update:active-folder-id', folderId: string): void
  (event: 'auto-target-fallback', payload: { message: string }): void
}>()
</script>

<template>
  <section class="battle-view__column battle-view__column--center grid min-h-0 min-w-0 gap-[10px] [grid-template-rows:auto_minmax(340px,1fr)_auto] max-[960px]:[grid-template-rows:auto]">
    <BattleTopInfo
      :current-tick="currentTick"
      :phase-label="phaseLabel"
      :time-scale="timeScale"
      :ally-name="allyName"
      :enemy-name="enemyName"
      :result-label="resultLabel"
      :field-state="fieldState"
    />

    <BattleArenaStage
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :engine="engine"
      :battle-distance="battleDistance"
      :settings-values="settingsValues"
      :time-scale="timeScale"
      :phase="phase"
      :is-paused="isPaused"
      @ring-center-click="emit('ring-center-click', $event)"
      @avatar-click="emit('avatar-click', $event)"
    />

    <section class="battle-view__command-zone grid gap-2">
      <section class="battle-view__command-slot grid min-h-[260px] w-[min(100%,var(--battle-command-panel-width))] justify-self-center border-0 bg-transparent p-0 max-[960px]:min-h-[220px]">
        <CommandPanel
          v-if="isCommandPanelVisibleActual"
          :player="allyParticipant"
          :participants="participants"
          :phase="phase"
          :is-paused="isPaused"
          :selected-skill-id="selectedSkillId"
          :selected-target-id="selectedTargetId"
          :target-range-slider-id="allyTargetRangeSliderId"
          :target-range="allyTargetRange"
          :target-range-min="TARGET_RANGE_MIN"
          :target-range-max="TARGET_RANGE_MAX"
          :target-range-step="TARGET_RANGE_STEP"
          :is-target-range-control-disabled="isAllyTargetRangeControlDisabled"
          :config="commandPanelConfig"
          :active-folder-id="activeCommandFolderId"
          :validate-command="validateCommand"
          :show-skill-icons="showSkillIcons"
          @update:selected-skill-id="emit('update:selected-skill-id', $event)"
          @update:selected-target-id="emit('update:selected-target-id', $event)"
          @update:target-range="emit('update:target-range', $event)"
          @issue-command="emit('issue-command', $event)"
          @update:active-folder-id="emit('update:active-folder-id', $event)"
          @auto-target-fallback="emit('auto-target-fallback', $event)"
        />

        <div v-else class="battle-view__command-empty grid min-h-full w-full place-items-center rounded-[10px] border border-dashed border-atb-border text-xs text-atb-muted">
          {{ t('command.waitingForReady') }}
        </div>
      </section>
    </section>
  </section>
</template>
