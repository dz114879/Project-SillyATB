<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import type { VNodeRef } from 'vue'
import type { Character } from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import type {
  BattleControlAction,
  BattleControlItem,
  BattleDebugToolAction,
  BattleDebugToolItem,
} from '../../configs/battleUi.config'
import type { UseI18nResult } from '../../useI18n'
import BattleControlConsole from '../BattleControlConsole.vue'
import CharacterPanel from '../CharacterPanel.vue'

defineProps<{
  shouldShowMobileBackdrop: boolean
  isLeftDrawerOpen: boolean
  isRightDrawerOpen: boolean
  setLeftDrawerRef: VNodeRef
  setRightDrawerRef: VNodeRef
  setLeftDrawerRailRef: VNodeRef
  setRightDrawerRailRef: VNodeRef
  allyParticipant: Character | null
  enemyParticipant: Character | null
  settingsValues: BattleSettingsValueMap
  controlItems: BattleControlItem[]
  debugTools: BattleDebugToolItem[]
  resolveControlLabel: (item: BattleControlItem) => string
  isControlDisabled: (item: BattleControlItem) => boolean
  isDebugToolDisabled: (item: BattleDebugToolItem) => boolean
  t: UseI18nResult['t']
}>()

const emit = defineEmits<{
  (event: 'control-action', action: BattleControlAction): void
  (event: 'debug-action', action: BattleDebugToolAction): void
  (event: 'open-settings'): void
  (event: 'open-logs'): void
  (event: 'toggle-left-drawer'): void
  (event: 'toggle-right-drawer'): void
  (event: 'backdrop-click'): void
}>()
</script>

<template>
    <div
      v-if="shouldShowMobileBackdrop"
      class="battle-view__drawer-backdrop"
      @click="emit('backdrop-click')"
    />

    <button
      :ref="setLeftDrawerRailRef"
      type="button"
      class="battle-view__drawer-rail battle-view__drawer-rail--left"
      :aria-label="`${isLeftDrawerOpen ? t('settings.close') : t('settings.open')} ${t('role.ally')}`"
      @click="emit('toggle-left-drawer')"
    >
      {{ isLeftDrawerOpen ? '◀' : '▶' }}
    </button>

    <button
      :ref="setRightDrawerRailRef"
      type="button"
      class="battle-view__drawer-rail battle-view__drawer-rail--right"
      :aria-label="`${isRightDrawerOpen ? t('settings.close') : t('settings.open')} ${t('role.enemy')}`"
      @click="emit('toggle-right-drawer')"
    >
      {{ isRightDrawerOpen ? '▶' : '◀' }}
    </button>

    <section
      :ref="setLeftDrawerRef"
      class="battle-view__side-drawer battle-view__side-drawer--left"
      :class="{
        'battle-view__side-drawer--open': isLeftDrawerOpen,
      }"
    >
      <section class="battle-view__ally-panel">
        <CharacterPanel
          v-if="allyParticipant"
          :participant="allyParticipant"
          :settings-values="settingsValues"
        />
        <div v-else class="battle-view__placeholder grid min-h-[180px] place-items-center rounded-xl border border-atb-border bg-atb-panel p-3 text-xs text-atb-muted">
          {{ t('battle.allyMissing') }}
        </div>
      </section>

      <BattleControlConsole
        :items="controlItems"
        :debug-tools="debugTools"
        :resolve-label="resolveControlLabel"
        :is-disabled="isControlDisabled"
        :is-debug-tool-disabled="isDebugToolDisabled"
        @action="emit('control-action', $event)"
        @debug-action="emit('debug-action', $event)"
      />

      <section class="battle-view__left-bottom grid items-end rounded-xl border border-atb-border bg-atb-panel p-[10px]">
        <UiButton variant="secondary" block @click="emit('open-settings')">
          {{ t('settings.toggle') }}
        </UiButton>
      </section>
    </section>

    <section
      :ref="setRightDrawerRef"
      class="battle-view__side-drawer battle-view__side-drawer--right"
      :class="{
        'battle-view__side-drawer--open': isRightDrawerOpen,
      }"
    >
      <section class="battle-view__enemy-panel">
        <CharacterPanel
          v-if="enemyParticipant"
          :participant="enemyParticipant"
          :settings-values="settingsValues"
        />
        <div v-else class="battle-view__placeholder grid min-h-[180px] place-items-center rounded-xl border border-atb-border bg-atb-panel p-3 text-xs text-atb-muted">
          {{ t('battle.enemyMissing') }}
        </div>
      </section>

      <section class="battle-view__log-dock grid content-end rounded-xl border border-atb-border bg-atb-panel p-[10px]">
        <UiButton variant="secondary" size="sm" block @click="emit('open-logs')">
          {{ t('logs.openModal') }}
        </UiButton>
      </section>
    </section>
</template>
