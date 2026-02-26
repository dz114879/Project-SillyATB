<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import type {
  BattleLogEntry,
  Character,
} from '@/domain/battle/types'
import type { BattleSettingCategoryDefinition } from '@/domain/settings/types'

import type { BattleOverlayType } from '../../composables/useBattleOverlay'
import type { BattleSettingItemViewModel } from '../../composables/settings/types'
import type { UseI18nResult } from '../../useI18n'
import BattleDebugStatModifierContent from '../BattleDebugStatModifierContent.vue'
import BattleDebugStatusApplierContent from '../BattleDebugStatusApplierContent.vue'
import BattleDebugStatusEditorContent from '../BattleDebugStatusEditorContent.vue'
import BattleLogsContent from '../BattleLogsContent.vue'
import BattleRoleInfoContent from '../BattleRoleInfoContent.vue'
import BattleSettingsContent from '../BattleSettingsContent.vue'

defineProps<{
  isOverlayOpen: boolean
  activeOverlay: BattleOverlayType
  overlayTitle: string
  selectedRoleInfoParticipant: Character | null
  enemyParticipant: Character | null
  showEnemySkillList: boolean
  showSkillIcons: boolean
  isDebugStatusOverlay: boolean
  categoryTabs: BattleSettingCategoryDefinition[]
  activeCategoryId: string
  settingItems: BattleSettingItemViewModel[]
  hotkeyBlacklistCodes: string[]
  settingFeedbackMap: Record<string, string>
  modalLogs: BattleLogEntry[]
  modalLogLimit: number
  t: UseI18nResult['t']
}>()

const emit = defineEmits<{
  (event: 'close-overlay'): void
  (event: 'category-change', categoryId: string): void
  (event: 'setting-change', payload: { id: string, value: string | number | boolean | null }): void
}>()
</script>

<template>
  <div v-if="isOverlayOpen" class="battle-view__overlay" @click.self="emit('close-overlay')">
    <section
      class="battle-view__modal"
      :class="{
        'battle-view__modal--debug-status': isDebugStatusOverlay,
        'battle-view__modal--role-info': activeOverlay === 'roleInfo',
      }"
      role="dialog"
      aria-modal="true"
    >
      <template v-if="activeOverlay === 'settings' || activeOverlay === 'logs' || activeOverlay === 'roleInfo'">
        <header class="battle-view__modal-header">
          <h3>{{ overlayTitle }}</h3>
          <UiButton variant="ghost" size="sm" @click="emit('close-overlay')">{{ t('settings.close') }}</UiButton>
        </header>

        <p v-if="activeOverlay === 'settings' || activeOverlay === 'logs'" class="battle-view__modal-hint">{{ t('battle.modalPausedHint') }}</p>
      </template>

      <BattleSettingsContent
        v-if="activeOverlay === 'settings'"
        :categories="categoryTabs"
        :active-category-id="activeCategoryId"
        :items="settingItems"
        :hotkey-blacklist-codes="hotkeyBlacklistCodes"
        :setting-feedback-map="settingFeedbackMap"
        @category-change="emit('category-change', $event)"
        @setting-change="emit('setting-change', $event)"
      />

      <BattleLogsContent
        v-else-if="activeOverlay === 'logs'"
        :logs="modalLogs"
        :limit="modalLogLimit"
      />

      <BattleRoleInfoContent
        v-else-if="activeOverlay === 'roleInfo'"
        :participant="selectedRoleInfoParticipant"
        :enemy-participant="enemyParticipant"
        :show-enemy-skill-list="showEnemySkillList"
        :show-skill-icons="showSkillIcons"
      />

      <BattleDebugStatusApplierContent
        v-else-if="activeOverlay === 'debugStatusApplier'"
        @close="emit('close-overlay')"
      />

      <BattleDebugStatusEditorContent
        v-else-if="activeOverlay === 'debugStatusEditor'"
        @close="emit('close-overlay')"
      />

      <BattleDebugStatModifierContent
        v-else-if="activeOverlay === 'debugStatModifier'"
        @close="emit('close-overlay')"
      />
    </section>
  </div>
</template>
