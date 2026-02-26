<script setup lang="ts">
import { storeToRefs } from 'pinia'
import {
  computed,
  watch,
} from 'vue'

import { BattleViewAsyncComponent, preloadBattleViewComponent } from '@/app/entry/battleViewAsyncComponent'
import { useAppBootstrap } from '@/app/bootstrap/useAppBootstrap'
import { useSettingsStore } from '@/store/settingsStore'
import EntryLoadingScreen from './components/EntryLoadingScreen.vue'

import { useAppLocaleSync } from './useAppLocaleSync'
import { useBattleEntryGate } from './useBattleEntryGate'

useAppLocaleSync()

const settingsStore = useSettingsStore()
const {
  settingsValues,
} = storeToRefs(settingsStore)

const {
  isReady,
  tasks,
  totalDurationMs,
} = useAppBootstrap()

const {
  shouldRenderBattleView,
  shouldShowEnterBattleButton,
  handleEnterBattle,
} = useBattleEntryGate({
  isReady,
  settingsValues,
})

const loadingScreenBaseProps = computed(() => {
  return {
    tasks: tasks.value,
    totalDurationMs: totalDurationMs.value,
  }
})

watch(
  isReady,
  (nextIsReady) => {
    if (!nextIsReady) {
      return
    }

    void preloadBattleViewComponent()
  },
  {
    immediate: true,
  },
)
</script>

<template>
  <EntryLoadingScreen
    v-if="!shouldRenderBattleView"
    v-bind="loadingScreenBaseProps"
    :show-enter-battle-button="shouldShowEnterBattleButton"
    @enter-battle="handleEnterBattle"
  />

  <Suspense v-else>
    <BattleViewAsyncComponent />

    <template #fallback>
      <EntryLoadingScreen
        v-bind="loadingScreenBaseProps"
      />
    </template>
  </Suspense>
</template>
