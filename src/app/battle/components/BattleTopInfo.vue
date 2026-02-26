<script setup lang="ts">
import type { BattleFieldStateViewModel } from '../composables/useBattleParticipants'
import { useI18n } from '../useI18n'
import BattleFieldIconSlot from './BattleFieldIconSlot.vue'

withDefaults(defineProps<{
  currentTick: number
  phaseLabel: string
  timeScale: number
  allyName: string
  enemyName: string
  resultLabel: string
  fieldState: BattleFieldStateViewModel | null
  tooltipEnabled?: boolean
}>(), {
  tooltipEnabled: false,
})

const { t } = useI18n()
</script>

<template>
  <section class="grid min-h-[52px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-atb-border bg-atb-panel px-[10px] py-[6px]">
    <div class="col-[1/2] flex min-w-0 flex-wrap gap-x-[10px] gap-y-1 text-[10px] text-atb-muted">
      <span>{{ t('labels.currentTick') }}: {{ currentTick }}</span>
      <span>{{ t('labels.phase') }}: {{ phaseLabel }}</span>
      <span>{{ t('labels.timeScale') }}: {{ timeScale.toFixed(2) }}</span>
      <span>{{ t('labels.result') }}: {{ resultLabel }}</span>
    </div>

    <div class="col-[2/3] inline-flex items-center justify-self-center gap-2 whitespace-nowrap">
      <strong class="max-w-[min(180px,22vw)] overflow-hidden text-ellipsis text-[clamp(14px,1.4vw,18px)] font-bold leading-[1.1] max-[900px]:max-w-[34vw] max-[900px]:text-[clamp(13px,3.6vw,16px)]">{{ allyName }}</strong>
      <span class="text-sm leading-none text-atb-muted">/</span>
      <strong class="max-w-[min(180px,22vw)] overflow-hidden text-ellipsis text-[clamp(14px,1.4vw,18px)] font-bold leading-[1.1] max-[900px]:max-w-[34vw] max-[900px]:text-[clamp(13px,3.6vw,16px)]">{{ enemyName }}</strong>
    </div>

    <div class="col-[3/4] flex min-w-0 justify-end">
      <BattleFieldIconSlot
        v-if="fieldState"
        :field-state="fieldState"
        :icon-url="fieldState.iconUrl"
        :tooltip-enabled="tooltipEnabled"
      />
    </div>
  </section>
</template>
