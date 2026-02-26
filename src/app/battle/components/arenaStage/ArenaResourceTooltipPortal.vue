<script setup lang="ts">
import type { CSSProperties } from 'vue'

const props = defineProps<{
  visible: boolean
  tooltipStyle: CSSProperties
  label: string
  valueText: string
}>()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.visible"
      class="pointer-events-none fixed z-[90] min-w-[172px] rounded-lg border border-white/30 bg-black/80 px-3 py-2 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-[2px]"
      :style="props.tooltipStyle"
      role="status"
      aria-live="polite"
    >
      <p class="text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-white/68">
        {{ props.label }}
      </p>
      <p class="mt-1 text-sm font-bold leading-none text-white [font-variant-numeric:tabular-nums]">
        {{ props.valueText }}
      </p>
    </div>
  </Teleport>
</template>
