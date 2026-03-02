<script setup lang="ts">
import { storeToRefs } from 'pinia'
import {
  computed,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'

import {
  TARGET_RANGE_MAX,
  TARGET_RANGE_MIN,
  TARGET_RANGE_STEP,
} from '@/domain/battle/constants'
import type {
  IssueCommandPayload,
  SkillId,
} from '@/domain/battle/types'
import {
  readBooleanSetting,
  readNumberSetting,
  readStringSetting,
} from '@/app/battle/configs/battleSettingsCatalog'
import { useBattleUiStore } from '@/store/battleUiStore'
import { useBattleStore } from '@/store/battleStore'
import { useSettingsStore } from '@/store/settingsStore'

import type { BattleDebugToolAction } from './configs/battleUi.config'
import { battleUiConfig } from './configs/battleUi.config'
import BattleViewCenterColumn from './components/view/BattleViewCenterColumn.vue'
import BattleViewClassicColumns from './components/view/BattleViewClassicColumns.vue'
import BattleViewImmersiveDrawers from './components/view/BattleViewImmersiveDrawers.vue'
import BattleViewOverlayHost from './components/view/BattleViewOverlayHost.vue'
import { useBattleAutoSlowMotion } from './composables/useBattleAutoSlowMotion'
import { useBattleAutoStart } from './composables/useBattleAutoStart'
import { useBattleCommandPanelVisibility } from './composables/useBattleCommandPanelVisibility'
import { useBattleControls } from './composables/useBattleControls'
import { useBattleDebugConsole } from './composables/useBattleDebugConsole'
import { useBattleEngineLifecycle } from './composables/useBattleEngineLifecycle'
import { useBattleHotkeys } from './composables/useBattleHotkeys'
import { useBattleLogVisibility } from './composables/useBattleLogVisibility'
import { useBattleOverlay } from './composables/useBattleOverlay'
import { useBattleParticipants } from './composables/useBattleParticipants'
import { useBattleRuntimeSettingsSync } from './composables/useBattleRuntimeSettingsSync'
import { useBattleSettings } from './composables/useBattleSettings'
import { useBattleSideDrawers } from './composables/useBattleSideDrawers'
import { useBattleSoundEffects } from './composables/useBattleSoundEffects'
import { useBattleCommandPanelState } from './composables/view/useBattleCommandPanelState'
import { useBattleViewLayoutMetrics } from './composables/view/useBattleViewLayoutMetrics'
import { useI18n } from './useI18n'

type LayoutMode = 'immersive' | 'classic'

const battleStore = useBattleStore()
const battleUiStore = useBattleUiStore()
const settingsStore = useSettingsStore()
const {
  phase,
  winnerId,
  battleConclusion,
  battleConclusionActorId,
  timeScale,
  isPaused,
  participants,
  runtimeSnapshot,
  engine,
} = storeToRefs(battleStore)

const {
  uiState,
} = storeToRefs(battleUiStore)

const {
  settingsValues,
} = storeToRefs(settingsStore)

const { t } = useI18n()

const allyTargetRangeSliderId = 'ally-target-range-slider'
const modalLogLimit = 1000
const selectedRoleInfoRole = ref<'ally' | 'enemy' | null>(null)

const battleViewRootRef = ref<HTMLElement | null>(null)
const leftDrawerRef = ref<HTMLElement | null>(null)
const rightDrawerRef = ref<HTMLElement | null>(null)
const leftDrawerRailRef = ref<HTMLElement | null>(null)
const rightDrawerRailRef = ref<HTMLElement | null>(null)

function resolveDrawerElement(target: Element | ComponentPublicInstance | null): HTMLElement | null {
  if (target instanceof HTMLElement) {
    return target
  }

  if (target && '$el' in target && target.$el instanceof HTMLElement) {
    return target.$el
  }

  return null
}

function setLeftDrawerRef(target: Element | ComponentPublicInstance | null): void {
  leftDrawerRef.value = resolveDrawerElement(target)
}

function setRightDrawerRef(target: Element | ComponentPublicInstance | null): void {
  rightDrawerRef.value = resolveDrawerElement(target)
}

function setLeftDrawerRailRef(target: Element | ComponentPublicInstance | null): void {
  leftDrawerRailRef.value = resolveDrawerElement(target)
}

function setRightDrawerRailRef(target: Element | ComponentPublicInstance | null): void {
  rightDrawerRailRef.value = resolveDrawerElement(target)
}

const {
  allyParticipant,
  enemyParticipant,
  currentTick,
  battleDistance,
  phaseLabel,
  battleResultLabel,
  fieldState,
} = useBattleParticipants({
  participants,
  runtimeSnapshot,
  phase,
  winnerId,
  battleConclusion,
  battleConclusionActorId,
  t,
})

const selectedRoleInfoParticipant = computed(() => {
  if (selectedRoleInfoRole.value === 'ally') {
    return allyParticipant.value
  }

  if (selectedRoleInfoRole.value === 'enemy') {
    return enemyParticipant.value
  }

  return null
})


const {
  modalLogs,
} = useBattleLogVisibility({
  runtimeSnapshot,
  settingsValues,
  recentLogLimit: battleUiConfig.log.recentCount,
  modalLogLimit,
})

const {
  controlItems,
  resolveControlLabel,
  isControlDisabled,
  handleControlAction,
} = useBattleControls({
  battleStore,
  phase,
  isPaused,
  timeScale,
  uiState,
  settingsValues,
  setSlowMotionEnabled: battleUiStore.setSlowMotionEnabled,
  t,
})

const {
  debugTools,
  isDebugToolDisabled,
} = useBattleDebugConsole({
  phase,
  isPaused,
  settingsValues,
})

const {
  categoryTabs,
  activeCategoryId,
  settingItems,
  setActiveCategory,
  handleSettingChange,
  hotkeyBlacklistCodes,
  settingFeedbackMap,
} = useBattleSettings({
  settingsStore,
  settingsValues,
  t,
})

const {
  activeOverlay,
  isOverlayOpen,
  overlayTitle,
  openOverlay,
  closeOverlay,
} = useBattleOverlay({
  phase,
  isPaused,
  runtimeSnapshot,
  modalLogLimit,
  pauseBattle: battleStore.pauseBattle,
  t,
})

useBattleAutoSlowMotion({
  phase,
  isPaused,
  timeScale,
  uiState,
  settingsValues,
  runtimeSnapshot,
  allyParticipant,
  participants,
  setTimeScale: battleStore.setTimeScale,
  appendSystemLog: battleStore.appendSystemLog,
})

useBattleEngineLifecycle({
  battleStore,
  timeScale,
  getSettingValue: settingsStore.getSettingValue,
  resetUiState: battleUiStore.resetUiState,
})

useBattleAutoStart({
  phase,
  settingsValues,
  startBattle: battleStore.startBattle,
})

useBattleRuntimeSettingsSync({
  settingsValues,
  uiState,
  setTimeScale: battleStore.setTimeScale,
  setSlowMotionEnabled: battleUiStore.setSlowMotionEnabled,
})

useBattleSoundEffects({
  engine,
})

const {
  isCommandPanelVisible,
} = useBattleCommandPanelVisibility({
  phase,
  allyParticipant,
  settingsValues,
  config: battleUiConfig.commandPanel,
})

const isRoleInfoPanelEnabled = computed(() => {
  return readBooleanSetting(settingsValues.value, 'info.enableRoleInfoPanel', true)
})

const showEnemySkillList = computed(() => {
  return readBooleanSetting(settingsValues.value, 'info.showEnemySkillList', true)
})

const allowManualPause = computed(() => {
  return readBooleanSetting(settingsValues.value, 'gameplay.allowManualPause', true)
})

const showSkillIcons = computed(() => {
  return readBooleanSetting(settingsValues.value, 'ui.showSkillIcons', true)
})

const layoutMode = computed<LayoutMode>(() => {
  const nextLayoutMode = readStringSetting(
    settingsValues.value,
    'ui.layoutMode',
    'immersive',
  )

  return nextLayoutMode === 'classic' ? 'classic' : 'immersive'
})

const isImmersiveLayout = computed(() => {
  return layoutMode.value === 'immersive'
})

const commandPanelWidthOffset = computed(() => {
  return readNumberSetting(
    settingsValues.value,
    'ui.commandPanelWidthOffset',
    0,
  )
})

const {
  battleViewStyleVars,
} = useBattleViewLayoutMetrics({
  battleViewRootRef,
  commandPanelWidthOffset,
  commandPanelWidthConfig: battleUiConfig.commandPanelWidth,
  sideDrawersConfig: battleUiConfig.sideDrawers,
})

const {
  isDesktopPointer,
  isLeftDrawerOpen,
  isRightDrawerOpen,
  shouldShowMobileBackdrop,
  toggleDrawerPinned,
  closeAllDrawers,
  handlePointerMove,
  handlePointerLeave,
} = useBattleSideDrawers({
  uiState,
  hostElementRef: battleViewRootRef,
  leftDrawerRef,
  rightDrawerRef,
  leftRailRef: leftDrawerRailRef,
  rightRailRef: rightDrawerRailRef,
  config: battleUiConfig.sideDrawers,
  setSideDockPinnedOpen: battleUiStore.setSideDockPinnedOpen,
  setSideDockHoverOpen: battleUiStore.setSideDockHoverOpen,
  closeAllSideDocks: battleUiStore.closeAllSideDocks,
})

watch(
  isImmersiveLayout,
  (nextIsImmersive) => {
    if (nextIsImmersive) {
      return
    }

    closeAllDrawers()
  },
  {
    immediate: true,
  },
)

watch(
  selectedRoleInfoParticipant,
  (nextParticipant) => {
    if (nextParticipant) {
      return
    }

    selectedRoleInfoRole.value = null
  },
)

const {
  isCommandPanelVisibleActual,
  forceOpenCommandPanel,
  handleCommandIssued,
} = useBattleCommandPanelState({
  phase,
  allyParticipant,
  isCommandPanelVisible,
})

useBattleHotkeys({
  settingsValues,
  openOverlayByHotkey: (type) => openOverlay(type),
  adjustAllyTargetRangeByDelta: handleHotkeyAdjustAllyTargetRangeByDelta,
  isOverlayOpen,
  player: allyParticipant,
  participants,
  phase,
  isPaused,
  selectedSkillId: computed(() => uiState.value.selectedSkillId),
  commandPanelConfig: battleUiConfig.commandPanel,
  setSelectedTargetId: battleUiStore.setSelectedTargetId,
  setActiveCommandFolderId: battleUiStore.setActiveCommandFolderId,
  forceOpenCommandPanel,
  handleControlAction,
  issueCommand: handleIssueCommand,
  getValidateCommand: () => engine.value?.validateCommand,
  appendSystemLog: battleStore.appendSystemLog,
  t,
})

const allyTargetRange = computed(() => {
  return allyParticipant.value?.targetRange ?? TARGET_RANGE_MIN
})

const isDebugStatusOverlay = computed(() => {
  return activeOverlay.value === 'debugStatusApplier'
    || activeOverlay.value === 'debugStatusEditor'
    || activeOverlay.value === 'debugStatModifier'
})

const isAllyTargetRangeControlDisabled = computed(() => {
  return !allyParticipant.value || phase.value === 'ended'
})

function handleIssueCommand(payload: IssueCommandPayload): void {
  battleStore.issueCommand(payload)
  handleCommandIssued()
}

function handleSelectedSkillChange(skillId: SkillId | null): void {
  battleUiStore.setSelectedSkillId(skillId)
}

function handleSelectedTargetChange(targetId: number | null): void {
  battleUiStore.setSelectedTargetId(targetId)
}

function handleActiveFolderChange(folderId: string): void {
  battleUiStore.setActiveCommandFolderId(folderId)
}

function handleAllyTargetRangeChange(nextRange: number): void {
  if (!allyParticipant.value) {
    return
  }

  if (!Number.isFinite(nextRange)) {
    return
  }

  battleStore.setParticipantTargetRange(allyParticipant.value.id, nextRange)
}

function handleHotkeyAdjustAllyTargetRangeByDelta(delta: number): void {
  if (!allyParticipant.value || !Number.isFinite(delta)) {
    return
  }

  const snappedDelta = Math.round(delta / TARGET_RANGE_STEP) * TARGET_RANGE_STEP

  if (!Number.isFinite(snappedDelta) || snappedDelta === 0) {
    return
  }

  const nextRange = Math.min(
    TARGET_RANGE_MAX,
    Math.max(
      TARGET_RANGE_MIN,
      Math.round((allyParticipant.value.targetRange + snappedDelta) / TARGET_RANGE_STEP) * TARGET_RANGE_STEP,
    ),
  )

  handleAllyTargetRangeChange(nextRange)
  battleStore.appendSystemLog(
    t('distance.targetRangeValue', {
      value: nextRange.toFixed(0),
    }),
  )
}

function handleAutoTargetFallback(payload: { message: string }): void {
  battleStore.appendSystemLog(payload.message)
}

function handleRingCenterClick(role: 'ally' | 'enemy'): void {
  if (role !== 'ally') {
    return
  }

  if (!allyParticipant.value || phase.value !== 'running') {
    return
  }

  forceOpenCommandPanel()
}

function handleAvatarClick(role: 'ally' | 'enemy'): void {
  if (!isRoleInfoPanelEnabled.value) {
    return
  }

  const participant = role === 'ally' ? allyParticipant.value : enemyParticipant.value

  if (!participant) {
    return
  }

  selectedRoleInfoRole.value = role
  openOverlay('roleInfo', { autoPause: allowManualPause.value })
}

function handleCloseOverlay(): void {
  if (activeOverlay.value === 'roleInfo') {
    selectedRoleInfoRole.value = null
  }
  closeOverlay()
}

function handleDebugAction(action: BattleDebugToolAction): void {
  if (action === 'openStatusApplier') {
    openOverlay('debugStatusApplier')
    return
  }

  if (action === 'openStatusEditor') {
    openOverlay('debugStatusEditor')
    return
  }

  openOverlay('debugStatModifier')
}

function handleBattleViewPointerMove(event: PointerEvent): void {
  if (!isImmersiveLayout.value) {
    return
  }

  handlePointerMove(event)
}

function handleBattleViewPointerLeave(): void {
  if (!isImmersiveLayout.value) {
    return
  }

  handlePointerLeave()
}

function handleLeftDrawerToggle(): void {
  toggleDrawerPinned('left')
}

function handleRightDrawerToggle(): void {
  toggleDrawerPinned('right')
}

function handleDrawerBackdropClick(): void {
  closeAllDrawers()
}
</script>

<template>
  <main
    ref="battleViewRootRef"
    class="battle-view relative grid h-screen min-h-0 gap-[10px] overflow-hidden p-[14px] text-atb-text max-[1200px]:gap-2"
    :class="{
      'battle-view--slow': uiState.isSlowMotionEnabled || timeScale < 1,
      'battle-view--immersive': isImmersiveLayout,
      'battle-view--classic': !isImmersiveLayout,
      'battle-view--left-drawer-open': isLeftDrawerOpen,
      'battle-view--right-drawer-open': isRightDrawerOpen,
      'battle-view--desktop-pointer': isDesktopPointer,
    }"
    :style="battleViewStyleVars"
    @pointermove="handleBattleViewPointerMove"
    @pointerleave="handleBattleViewPointerLeave"
  >
    <BattleViewImmersiveDrawers
      v-if="isImmersiveLayout"
      :should-show-mobile-backdrop="shouldShowMobileBackdrop"
      :is-left-drawer-open="isLeftDrawerOpen"
      :is-right-drawer-open="isRightDrawerOpen"
      :set-left-drawer-ref="setLeftDrawerRef"
      :set-right-drawer-ref="setRightDrawerRef"
      :set-left-drawer-rail-ref="setLeftDrawerRailRef"
      :set-right-drawer-rail-ref="setRightDrawerRailRef"
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :settings-values="settingsValues"
      :control-items="controlItems"
      :debug-tools="debugTools"
      :resolve-control-label="resolveControlLabel"
      :is-control-disabled="isControlDisabled"
      :is-debug-tool-disabled="isDebugToolDisabled"
      :t="t"
      @control-action="handleControlAction"
      @debug-action="handleDebugAction"
      @open-settings="openOverlay('settings')"
      @open-logs="openOverlay('logs')"
      @toggle-left-drawer="handleLeftDrawerToggle"
      @toggle-right-drawer="handleRightDrawerToggle"
      @backdrop-click="handleDrawerBackdropClick"
    />

    <BattleViewClassicColumns
      v-if="!isImmersiveLayout"
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :settings-values="settingsValues"
      :control-items="controlItems"
      :debug-tools="debugTools"
      :resolve-control-label="resolveControlLabel"
      :is-control-disabled="isControlDisabled"
      :is-debug-tool-disabled="isDebugToolDisabled"
      :t="t"
      @control-action="handleControlAction"
      @debug-action="handleDebugAction"
      @open-settings="openOverlay('settings')"
      @open-logs="openOverlay('logs')"
    >
      <BattleViewCenterColumn
        :current-tick="currentTick"
        :phase-label="phaseLabel"
        :time-scale="timeScale"
        :ally-name="allyParticipant?.name ?? t('role.ally')"
        :enemy-name="enemyParticipant?.name ?? t('role.enemy')"
        :result-label="battleResultLabel"
        :field-state="fieldState"
        :ally-participant="allyParticipant"
        :enemy-participant="enemyParticipant"
        :engine="engine"
        :battle-distance="battleDistance"
        :settings-values="settingsValues"
        :participants="participants"
        :phase="phase"
        :is-paused="isPaused"
        :selected-skill-id="uiState.selectedSkillId"
        :selected-target-id="uiState.selectedTargetId"
        :active-command-folder-id="uiState.activeCommandFolderId"
        :ally-target-range-slider-id="allyTargetRangeSliderId"
        :ally-target-range="allyTargetRange"
        :is-command-panel-visible-actual="isCommandPanelVisibleActual"
        :is-ally-target-range-control-disabled="isAllyTargetRangeControlDisabled"
        :command-panel-config="battleUiConfig.commandPanel"
        :validate-command="engine?.validateCommand"
        :show-skill-icons="showSkillIcons"
        :t="t"
        @ring-center-click="handleRingCenterClick"
        @avatar-click="handleAvatarClick"
        @update:selected-skill-id="handleSelectedSkillChange"
        @update:selected-target-id="handleSelectedTargetChange"
        @update:target-range="handleAllyTargetRangeChange"
        @issue-command="handleIssueCommand"
        @update:active-folder-id="handleActiveFolderChange"
        @auto-target-fallback="handleAutoTargetFallback"
      />
    </BattleViewClassicColumns>

    <BattleViewCenterColumn
      v-else
      :current-tick="currentTick"
      :phase-label="phaseLabel"
      :time-scale="timeScale"
      :ally-name="allyParticipant?.name ?? t('role.ally')"
      :enemy-name="enemyParticipant?.name ?? t('role.enemy')"
      :result-label="battleResultLabel"
      :field-state="fieldState"
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :engine="engine"
      :battle-distance="battleDistance"
      :settings-values="settingsValues"
      :participants="participants"
      :phase="phase"
      :is-paused="isPaused"
      :selected-skill-id="uiState.selectedSkillId"
      :selected-target-id="uiState.selectedTargetId"
      :active-command-folder-id="uiState.activeCommandFolderId"
      :ally-target-range-slider-id="allyTargetRangeSliderId"
      :ally-target-range="allyTargetRange"
      :is-command-panel-visible-actual="isCommandPanelVisibleActual"
      :is-ally-target-range-control-disabled="isAllyTargetRangeControlDisabled"
      :command-panel-config="battleUiConfig.commandPanel"
      :validate-command="engine?.validateCommand"
      :show-skill-icons="showSkillIcons"
      :t="t"
      @ring-center-click="handleRingCenterClick"
      @avatar-click="handleAvatarClick"
      @update:selected-skill-id="handleSelectedSkillChange"
      @update:selected-target-id="handleSelectedTargetChange"
      @update:target-range="handleAllyTargetRangeChange"
      @issue-command="handleIssueCommand"
      @update:active-folder-id="handleActiveFolderChange"
      @auto-target-fallback="handleAutoTargetFallback"
    />

    <BattleViewOverlayHost
      :is-overlay-open="isOverlayOpen"
      :active-overlay="activeOverlay"
      :selected-role-info-participant="selectedRoleInfoParticipant"
      :enemy-participant="enemyParticipant"
      :show-enemy-skill-list="showEnemySkillList"
      :show-skill-icons="showSkillIcons"
      :overlay-title="overlayTitle"
      :is-debug-status-overlay="isDebugStatusOverlay"
      :category-tabs="categoryTabs"
      :active-category-id="activeCategoryId"
      :setting-items="settingItems"
      :hotkey-blacklist-codes="hotkeyBlacklistCodes"
      :setting-feedback-map="settingFeedbackMap"
      :modal-logs="modalLogs"
      :modal-log-limit="modalLogLimit"
      :t="t"
      @close-overlay="handleCloseOverlay"
      @category-change="setActiveCategory"
      @setting-change="handleSettingChange($event.id, $event.value)"
    />
  </main>
</template>

<style src="./styles/battleView.layout.css"></style>
<style src="./styles/battleView.drawers.css"></style>
<style src="./styles/battleView.overlay.css"></style>
