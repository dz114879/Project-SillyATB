<script setup lang="ts">
import {
  computed,
  ref,
  toRef,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type { Character } from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'
import type { BattleEngine } from '@/engine/battleEngine'

import { readBooleanSetting, readStringSetting } from '../configs/battleSettingsCatalog'
import { useArenaAssetFallbacks } from '../composables/arenaStage/useArenaAssetFallbacks'
import {
  type ArenaStatusViewModel,
  useArenaStatusModels,
} from '../composables/arenaStage/useArenaStatusModels'
import {
  useArenaGaugeModels,
} from '../composables/arenaStage/useArenaGaugeModels'
import { useArenaInterruptFx } from '../composables/arenaStage/useArenaInterruptFx'
import { useArenaLayoutMetrics } from '../composables/arenaStage/useArenaLayoutMetrics'
import { useArenaResourceTooltip } from '../composables/arenaStage/useArenaResourceTooltip'
import { useArenaStatusTooltip } from '../composables/arenaStage/useArenaStatusTooltip'
import { useArenaDialogueBubbles } from '../composables/arenaStage/useArenaDialogueBubbles'
import { useI18n } from '../useI18n'
import ArenaAvatarCorners from './arenaStage/ArenaAvatarCorners.vue'
import ArenaPortraitLayer from './arenaStage/ArenaPortraitLayer.vue'
import ArenaResourceBars from './arenaStage/ArenaResourceBars.vue'
import ArenaResourceTooltipPortal from './arenaStage/ArenaResourceTooltipPortal.vue'
import ArenaSideGauges from './arenaStage/ArenaSideGauges.vue'
import ArenaStatusRow from './arenaStage/ArenaStatusRow.vue'
import ArenaStatusTooltipPortal from './arenaStage/ArenaStatusTooltipPortal.vue'

const props = defineProps<{
  allyParticipant: Character | null
  enemyParticipant: Character | null
  engine: BattleEngine | null
  battleDistance: number
  settingsValues: BattleSettingsValueMap
  timeScale: number
  phase: BattlePhase
  isPaused: boolean
}>()

const emit = defineEmits<{
  (event: 'ring-center-click', role: 'ally' | 'enemy'): void
  (event: 'avatar-click', role: 'ally' | 'enemy'): void
}>()

const { t } = useI18n()

const arenaElement = ref<HTMLElement | null>(null)

const allyParticipant = toRef(props, 'allyParticipant')
const enemyParticipant = toRef(props, 'enemyParticipant')
const engine = toRef(props, 'engine')
const battleDistance = toRef(props, 'battleDistance')
const timeScale = toRef(props, 'timeScale')
const settingsValues = toRef(props, 'settingsValues')
const phase = toRef(props, 'phase')
const isPaused = toRef(props, 'isPaused')

function handleRingCenterClick(role: 'ally' | 'enemy'): void {
  emit('ring-center-click', role)
}

function handleAvatarClick(role: 'ally' | 'enemy'): void {
  emit('avatar-click', role)
}

const hpLabel = computed(() => t('labels.hp'))
const mpLabel = computed(() => t('labels.mp'))

const {
  resourceTooltipState,
  resourceTooltipStyle,
  resourceTooltipLabel,
  resourceTooltipValueText,
  handleResourceHoverStart,
  handleResourceHoverMove,
  handleResourceHoverEnd,
} = useArenaResourceTooltip({
  hpLabel,
  mpLabel,
})

const arenaBackgroundId = computed(() => {
  return readStringSetting(props.settingsValues, 'ui.arenaBackground', 'none')
})

const {
  allyPortrait,
  enemyPortrait,
  allyAvatar,
  enemyAvatar,
  hasAllyAvatar,
  hasEnemyAvatar,
  arenaBackgroundSrc,
  handlePortraitError,
  handleAvatarError,
  handleArenaBackgroundError,
  handleStatusIconError,
  isStatusIconUrlFailed,
} = useArenaAssetFallbacks({
  allyParticipant,
  enemyParticipant,
  arenaBackgroundId,
})

const showAllyArenaStatuses = computed(() => {
  return readBooleanSetting(props.settingsValues, 'info.ally.statusEffects', true)
})

const showEnemyArenaStatuses = computed(() => {
  return readBooleanSetting(props.settingsValues, 'info.enemy.statusEffects', true)
})

const showAllyMpGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.ally.mpGauge', true))
const showEnemyMpGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.enemy.mpGauge', true))

const showAllyActionGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.ally.actionGauge', true))
const showEnemyActionGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.enemy.actionGauge', true))

const showAllyMoveGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.ally.moveGauge', true))
const showEnemyMoveGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.enemy.moveGauge', true))

const showAllyCastGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.ally.castGauge', true))
const showEnemyCastGauge = computed(() => readBooleanSetting(props.settingsValues, 'info.enemy.castGauge', true))

const gaugeStyle = computed(() => {
  return readStringSetting(props.settingsValues, 'ui.gaugeStyle', 'bar')
})

const isDoubleRingGaugeStyle = computed(() => {
  return gaugeStyle.value === 'doubleRing'
})

const isBarGaugeStyle = computed(() => !isDoubleRingGaugeStyle.value)

type ArenaStatusRole = 'ally' | 'enemy'

interface ArenaStatusEntry {
  runtimeKey: string
  status: ArenaStatusViewModel
}

function toRuntimeStatusKey(role: ArenaStatusRole, statusKey: string): string {
  return `${role}:${statusKey}`
}

function getStatusAriaLabel(status: ArenaStatusViewModel): string {
  const suffix = status.stackCount > 1 ? ` ${status.stackText}` : ''
  return `${status.name}${suffix} [${status.durationText}]`
}

const {
  allyArenaStatuses,
  enemyArenaStatuses,
} = useArenaStatusModels({
  allyParticipant,
  enemyParticipant,
  showAllyArenaStatuses,
  showEnemyArenaStatuses,
})

const allyArenaStatusEntries = computed<ArenaStatusEntry[]>(() => {
  return allyArenaStatuses.value.map((status) => ({
    runtimeKey: toRuntimeStatusKey('ally', status.key),
    status,
  }))
})

const enemyArenaStatusEntries = computed<ArenaStatusEntry[]>(() => {
  return enemyArenaStatuses.value.map((status) => ({
    runtimeKey: toRuntimeStatusKey('enemy', status.key),
    status,
  }))
})

const arenaStatusMap = computed(() => {
  const statusMap = new Map<string, ArenaStatusViewModel>()

  for (const entry of allyArenaStatusEntries.value) {
    statusMap.set(entry.runtimeKey, entry.status)
  }

  for (const entry of enemyArenaStatusEntries.value) {
    statusMap.set(entry.runtimeKey, entry.status)
  }

  return statusMap
})

const {
  tooltipId,
  tooltipElement,
  tooltipStyle,
  activeStatus,
  isTooltipVisible,
  shouldShowDetail,
  shouldShowShiftHint,
  isStatusActive,
  isStatusLocked,
  onStatusMouseEnter,
  onStatusMouseMove,
  onStatusMouseLeave,
  onStatusClick,
  onStatusFocus,
  onStatusBlur,
  onStatusKeydown,
  onDetailToggleClick,
} = useArenaStatusTooltip({
  statusMap: arenaStatusMap,
})

function setStatusTooltipElement(element: HTMLElement | null): void {
  tooltipElement.value = element
}

const {
  allyHpGauge,
  enemyHpGauge,
  allyMpGauge,
  enemyMpGauge,
  allyActionGauge,
  enemyActionGauge,
  allyMoveGauge,
  enemyMoveGauge,
  allyCastTrackVisible,
  enemyCastTrackVisible,
  allyCastFillStyle,
  enemyCastFillStyle,
} = useArenaGaugeModels({
  allyParticipant,
  enemyParticipant,
  showAllyMpGauge,
  showEnemyMpGauge,
  showAllyActionGauge,
  showEnemyActionGauge,
  showAllyMoveGauge,
  showEnemyMoveGauge,
  showAllyCastGauge,
  showEnemyCastGauge,
})

const { arenaStyle } = useArenaLayoutMetrics({
  arenaElement,
  battleDistance,
  timeScale,
})

const {
  allyInterruptFx,
  enemyInterruptFx,
} = useArenaInterruptFx({
  allyParticipant,
  enemyParticipant,
  engine,
})

const {
  allyBubbleVM: allyBubbleVm,
  enemyBubbleVM: enemyBubbleVm,
} = useArenaDialogueBubbles({
  allyParticipant,
  enemyParticipant,
  engine,
  settingsValues,
  phase,
  isPaused,
})

const shouldShowArenaPlaceholder = computed(() => {
  return !allyPortrait.value && !enemyPortrait.value
})
</script>

<template>
  <section ref="arenaElement" class="battle-view__arena relative isolate min-h-[350px] overflow-hidden rounded-xl border border-atb-border bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0))] p-3 max-[900px]:min-h-[310px]" :style="arenaStyle">
    <div v-if="arenaBackgroundSrc" class="battle-view__arena-bg pointer-events-none absolute inset-0 z-0 flex items-end justify-center overflow-hidden" aria-hidden="true">
      <img
        :src="arenaBackgroundSrc"
        alt=""
        @error="handleArenaBackgroundError"
      >
    </div>

    <div class="battle-view__resource-layer pointer-events-none absolute left-[118px] right-[118px] top-2 z-[5] grid gap-2 max-[1100px]:left-[106px] max-[1100px]:right-[106px] max-[900px]:left-[18px] max-[900px]:right-[18px]">
      <ArenaResourceBars
        :ally-hp-gauge="allyHpGauge"
        :enemy-hp-gauge="enemyHpGauge"
        :ally-mp-gauge="allyMpGauge"
        :enemy-mp-gauge="enemyMpGauge"
        :hp-label="t('labels.hp')"
        :mp-label="t('labels.mp')"
        :distance-label="t('labels.distance')"
        :battle-distance="battleDistance"
        @resource-hover-start="handleResourceHoverStart"
        @resource-hover-move="handleResourceHoverMove"
        @resource-hover-end="handleResourceHoverEnd"
      />

      <ArenaStatusRow
        :ally-entries="allyArenaStatusEntries"
        :enemy-entries="enemyArenaStatusEntries"
        :tooltip-id="tooltipId"
        :is-status-active="isStatusActive"
        :is-status-locked="isStatusLocked"
        :get-status-aria-label="getStatusAriaLabel"
        :is-status-icon-url-failed="isStatusIconUrlFailed"
        @status-mouse-enter="onStatusMouseEnter"
        @status-mouse-move="onStatusMouseMove"
        @status-mouse-leave="onStatusMouseLeave"
        @status-click="onStatusClick"
        @status-focus="onStatusFocus"
        @status-blur="onStatusBlur"
        @status-keydown="onStatusKeydown"
        @status-icon-error="handleStatusIconError"
      />
    </div>

    <ArenaResourceTooltipPortal
      :visible="resourceTooltipState.visible"
      :tooltip-style="resourceTooltipStyle"
      :label="resourceTooltipLabel"
      :value-text="resourceTooltipValueText"
    />

    <ArenaStatusTooltipPortal
      :visible="isTooltipVisible"
      :tooltip-id="tooltipId"
      :set-tooltip-element="setStatusTooltipElement"
      :tooltip-style="tooltipStyle"
      :active-status="activeStatus"
      :should-show-detail="shouldShowDetail"
      :should-show-shift-hint="shouldShowShiftHint"
      :detail-toggle-aria-label="t('battle.aria.statusDetailToggle')"
      @detail-toggle="onDetailToggleClick"
    />

    <ArenaSideGauges
      :is-bar-gauge-style="isBarGaugeStyle"
      :ally-action-gauge="allyActionGauge"
      :enemy-action-gauge="enemyActionGauge"
      :ally-move-gauge="allyMoveGauge"
      :enemy-move-gauge="enemyMoveGauge"
    />

    <ArenaPortraitLayer
      :ally-portrait="allyPortrait"
      :enemy-portrait="enemyPortrait"
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :is-double-ring-gauge-style="isDoubleRingGaugeStyle"
      :show-ally-action-gauge="showAllyActionGauge"
      :show-enemy-action-gauge="showEnemyActionGauge"
      :show-ally-move-gauge="showAllyMoveGauge"
      :show-enemy-move-gauge="showEnemyMoveGauge"
      :ally-cast-track-visible="allyCastTrackVisible"
      :enemy-cast-track-visible="enemyCastTrackVisible"
      :ally-cast-fill-style="allyCastFillStyle"
      :enemy-cast-fill-style="enemyCastFillStyle"
      :ally-interrupt-fx="allyInterruptFx"
      :enemy-interrupt-fx="enemyInterruptFx"
      :ally-role-label="t('role.ally')"
      :enemy-role-label="t('role.enemy')"
      :interrupted-text="t('battle.interrupted')"
      :critical-text="t('battle.critical')"
      :evaded-text="t('battle.evaded')"
      :ally-bubble-vm="allyBubbleVm"
      :enemy-bubble-vm="enemyBubbleVm"
      @ring-center-click="handleRingCenterClick"
      @portrait-error="handlePortraitError"
    />

    <ArenaAvatarCorners
      :ally-participant="allyParticipant"
      :enemy-participant="enemyParticipant"
      :ally-avatar="allyAvatar"
      :enemy-avatar="enemyAvatar"
      :has-ally-avatar="hasAllyAvatar"
      :has-enemy-avatar="hasEnemyAvatar"
      @avatar-error="handleAvatarError"
      @avatar-click="handleAvatarClick"
    />

    <div v-if="shouldShowArenaPlaceholder" class="battle-view__arena-placeholder pointer-events-none absolute inset-0 z-[1] grid place-items-center text-xs text-atb-muted">
      {{ t('battle.arenaPlaceholder') }}
    </div>
  </section>
</template>

<style scoped>
.battle-view__arena {
  --arena-portrait-offset: 90px;
  --arena-portrait-width: 150px;
  --arena-status-icon-size: 32px;
  --arena-move-transition-ms: 100ms;
}

.battle-view__arena::before {
  content: '';
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 50%;
  width: 1px;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.1);
  z-index: 1;
}

.battle-view__arena-bg img {
  display: block;
  width: auto;
  height: auto;
  max-width: none;
  max-height: none;
  object-fit: none;
  object-position: center bottom;
}
</style>
