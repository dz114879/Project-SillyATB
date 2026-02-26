import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  type CSSProperties,
  type Ref,
} from 'vue'

import { TARGET_RANGE_MAX } from '@/domain/battle/constants'
import { getTickDurationMs } from '@/domain/battle/tickTiming'

const ARENA_EDGE_PADDING_PX = 32
const ARENA_CENTER_GAP_MIN_PX = 32
const ARENA_PORTRAIT_BASE_WIDTH_PX = 150
const ARENA_PORTRAIT_MIN_WIDTH_PX = 86
const ARENA_STATUS_ICON_SIZE_PX = 32

export interface UseArenaLayoutMetricsOptions {
  arenaElement: Ref<HTMLElement | null>
  battleDistance: Ref<number>
  timeScale: Ref<number>
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function lerp(start: number, end: number, ratio: number): number {
  return start + ((end - start) * ratio)
}

export function useArenaLayoutMetrics(options: UseArenaLayoutMetricsOptions) {
  const arenaWidth = ref(0)

  let arenaResizeObserver: ResizeObserver | null = null

  function updateArenaSize(): void {
    arenaWidth.value = options.arenaElement.value?.clientWidth ?? 0
  }

  const portraitWidthPx = computed(() => {
    if (arenaWidth.value <= 0) {
      return ARENA_PORTRAIT_BASE_WIDTH_PX
    }

    const maxWidthByArena = Math.max(
      ARENA_PORTRAIT_MIN_WIDTH_PX,
      (arenaWidth.value - (ARENA_EDGE_PADDING_PX * 2)) / 2,
    )

    return Math.min(ARENA_PORTRAIT_BASE_WIDTH_PX, maxWidthByArena)
  })

  const portraitOffsetPx = computed(() => {
    const portraitWidth = portraitWidthPx.value
    const minOffset = (portraitWidth / 2) + (ARENA_CENTER_GAP_MIN_PX / 2)

    if (arenaWidth.value <= 0) {
      return minOffset
    }

    const maxOffset = (arenaWidth.value / 2) - (portraitWidth / 2) - ARENA_EDGE_PADDING_PX
    const normalizedDistance = clamp(options.battleDistance.value / TARGET_RANGE_MAX, 0, 1)

    if (maxOffset >= minOffset) {
      return lerp(minOffset, maxOffset, normalizedDistance)
    }

    const fallbackOffsetMax = Math.max(0, (arenaWidth.value / 2) - (portraitWidth / 2))
    return clamp(minOffset, 0, fallbackOffsetMax)
  })

  const arenaStyle = computed<CSSProperties>(() => {
    return {
      '--arena-portrait-offset': `${portraitOffsetPx.value.toFixed(2)}px`,
      '--arena-portrait-width': `${portraitWidthPx.value.toFixed(2)}px`,
      '--arena-status-icon-size': `${ARENA_STATUS_ICON_SIZE_PX}px`,
      '--arena-move-transition-ms': `${getTickDurationMs(options.timeScale.value).toFixed(0)}ms`,
    }
  })

  onMounted(() => {
    updateArenaSize()

    if (typeof ResizeObserver === 'function') {
      arenaResizeObserver = new ResizeObserver(() => {
        updateArenaSize()
      })

      if (options.arenaElement.value) {
        arenaResizeObserver.observe(options.arenaElement.value)
      }
    }
  })

  onBeforeUnmount(() => {
    arenaResizeObserver?.disconnect()
    arenaResizeObserver = null
  })

  return {
    arenaStyle,
    portraitWidthPx,
    portraitOffsetPx,
  }
}
