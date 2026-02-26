<script setup lang="ts">
import UiHotkeyInput from '@/components/ui/UiHotkeyInput.vue'
import UiHotkeyListEditor from '@/components/ui/UiHotkeyListEditor.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import type { BattleSettingCategoryDefinition } from '@/domain/settings/types'

import type { BattleSettingItemViewModel } from '../composables/settings/types'

defineProps<{
  categories: BattleSettingCategoryDefinition[]
  activeCategoryId: string
  items: BattleSettingItemViewModel[]
  hotkeyBlacklistCodes: string[]
  settingFeedbackMap: Record<string, string>
}>()

const emit = defineEmits<{
  (event: 'category-change', categoryId: string): void
  (event: 'setting-change', payload: { id: string, value: string | number | boolean | null }): void
}>()
</script>

<template>
  <div class="battle-settings-content">
    <aside class="battle-settings-content__categories">
      <button
        v-for="category in categories"
        :key="category.id"
        type="button"
        class="battle-settings-content__category-button"
        :class="{
          'battle-settings-content__category-button--active': category.id === activeCategoryId,
        }"
        @click="emit('category-change', category.id)"
      >
        {{ category.label }}
      </button>
    </aside>

    <section class="battle-settings-content__settings">
      <div
        v-for="item in items"
        :key="item.id"
        class="battle-settings-content__field"
        :style="{
          '--setting-indent-level': item.indentLevel,
        }"
      >
        <div class="battle-settings-content__field-title">
          <span>{{ item.label }}</span>
          <small v-if="item.locked">锁定</small>
        </div>

        <UiSlider
          v-if="item.controlType === 'slider' && typeof item.value === 'number'"
          :model-value="item.value"
          :min="item.min ?? item.value"
          :max="item.max ?? item.value"
          :step="item.step ?? 1"
          :disabled="item.locked"
          @update:model-value="emit('setting-change', { id: item.id, value: $event })"
        >
          <template #value="slotProps">
            {{ slotProps.value }}
          </template>
        </UiSlider>

        <UiHotkeyInput
          v-else-if="item.controlType === 'hotkey' && typeof item.value === 'string'"
          :model-value="item.value"
          :disabled="item.locked"
          :blacklist-codes="hotkeyBlacklistCodes"
          :feedback-message="settingFeedbackMap[item.id] ?? ''"
          @update:model-value="emit('setting-change', { id: item.id, value: $event })"
        />

        <UiHotkeyListEditor
          v-else-if="item.controlType === 'hotkeyList' && typeof item.value === 'string'"
          :model-value="item.value"
          :disabled="item.locked"
          :feedback-message="settingFeedbackMap[item.id] ?? ''"
          @update:model-value="emit('setting-change', { id: item.id, value: $event })"
        />

        <UiSelect
          v-else
          :model-value="item.value"
          :options="item.options"
          :disabled="item.locked"
          @update:model-value="emit('setting-change', { id: item.id, value: $event })"
        />
      </div>

      <p v-if="items.length === 0" class="battle-settings-content__empty">
        当前分类下没有可见设置项。
      </p>
    </section>
  </div>
</template>

<style scoped>
.battle-settings-content {
  min-height: 0;
  height: 100%;
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  gap: 12px;
}

.battle-settings-content__categories {
  min-height: 0;
  display: grid;
  align-content: start;
  gap: 8px;
}

.battle-settings-content__category-button {
  min-height: 34px;
  padding: 0 10px;
  border: 1px solid var(--atb-border-color);
  border-radius: 8px;
  background: var(--atb-panel-bg);
  color: var(--atb-text-color);
  cursor: pointer;
  text-align: left;
}

.battle-settings-content__category-button--active {
  border-color: var(--atb-focus-color);
  box-shadow: inset 0 0 0 1px var(--atb-focus-color);
}

.battle-settings-content__settings {
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  display: grid;
  align-content: start;
  align-items: start;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.battle-settings-content__field {
  --setting-indent-level: 0;
  display: grid;
  align-content: start;
  gap: 4px;
  padding-left: calc(var(--setting-indent-level) * 12px);
}

.battle-settings-content__field-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--atb-text-muted);
}

.battle-settings-content__field-title small {
  color: var(--atb-focus-color);
}

.battle-settings-content__empty {
  margin: 0;
  grid-column: 1 / -1;
  font-size: 12px;
  color: var(--atb-text-muted);
}

@media (max-width: 720px) {
  .battle-settings-content {
    grid-template-columns: minmax(0, 1fr);
  }

  .battle-settings-content__categories {
    grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  }

  .battle-settings-content__category-button {
    text-align: center;
  }

  .battle-settings-content__settings {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
