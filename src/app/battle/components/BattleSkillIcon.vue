<script setup lang="ts">
import {
  computed,
  ref,
  watch,
} from 'vue'

const props = withDefaults(defineProps<{
  iconUrl: string | null
  fallbackText?: string
  alt?: string
}>(), {
  fallbackText: '',
  alt: '',
})

const hasImageLoadError = ref(false)

watch(
  () => props.iconUrl,
  () => {
    hasImageLoadError.value = false
  },
)

const normalizedFallbackText = computed(() => {
  const trimmedFallbackText = props.fallbackText.trim()

  if (!trimmedFallbackText) {
    return '?'
  }

  return trimmedFallbackText.slice(0, 1).toUpperCase()
})

const shouldShowImage = computed(() => {
  return Boolean(props.iconUrl) && !hasImageLoadError.value
})

function handleImageError(): void {
  hasImageLoadError.value = true
}
</script>

<template>
  <span class="battle-skill-icon">
    <img
      v-if="shouldShowImage"
      :src="iconUrl ?? ''"
      :alt="alt"
      class="battle-skill-icon__image"
      @error="handleImageError"
    >

    <span v-else class="battle-skill-icon__fallback">{{ normalizedFallbackText }}</span>
  </span>
</template>

<style scoped>
.battle-skill-icon {
  display: inline-grid;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  place-items: center;
  overflow: hidden;
  border: 1px solid color-mix(in oklab, var(--atb-border-color) 82%, black 18%);
  border-radius: 0;
  background: color-mix(in oklab, var(--atb-panel-bg) 86%, black 14%);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 4%);
}

.battle-skill-icon__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.battle-skill-icon__fallback {
  display: inline-grid;
  width: 100%;
  height: 100%;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
  color: color-mix(in oklab, var(--atb-text-color) 85%, white 15%);
  background: radial-gradient(circle at 30% 20%, rgb(255 255 255 / 16%), transparent 48%),
    color-mix(in oklab, var(--atb-panel-bg) 80%, black 20%);
}
</style>
