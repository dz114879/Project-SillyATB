import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  type Ref,
} from 'vue'

import type {
  CommandPanelWidthUiConfig,
  SideDrawersUiConfig,
} from '../../configs/battleUi.config'

const BATTLE_VIEW_PADDING_PX = 14
const CLASSIC_LAYOUT_COMPACT_BREAKPOINT_PX = 1200
const CLASSIC_LAYOUT_MOBILE_BREAKPOINT_PX = 960

interface ClassicLayoutMetrics {
  sideMin: number
  sideMax: number
  centerMin: number
  gap: number
}

interface UseBattleViewLayoutMetricsOptions {
  battleViewRootRef: Ref<HTMLElement | null>
  commandPanelWidthOffset: Ref<number>
  commandPanelWidthConfig: CommandPanelWidthUiConfig
  sideDrawersConfig: SideDrawersUiConfig
}

function clampWidth(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function resolveClassicLayoutMetrics(viewportWidth: number): ClassicLayoutMetrics {
  if (viewportWidth <= CLASSIC_LAYOUT_COMPACT_BREAKPOINT_PX) {
    return {
      sideMin: 132,
      sideMax: 160,
      centerMin: 430,
      gap: 8,
    }
  }

  return {
    sideMin: 150,
    sideMax: 180,
    centerMin: 580,
    gap: 10,
  }
}

function resolveClassicCommandPanelBaseWidth(
  containerWidth: number,
  viewportWidth: number,
): number {
  const contentWidth = Math.max(0, containerWidth - BATTLE_VIEW_PADDING_PX * 2)

  if (viewportWidth <= CLASSIC_LAYOUT_MOBILE_BREAKPOINT_PX) {
    return Math.max(260, contentWidth)
  }

  const layoutMetrics = resolveClassicLayoutMetrics(viewportWidth)
  const availableTrackWidth = Math.max(0, contentWidth - layoutMetrics.gap * 2)
  const minTotalWidth = layoutMetrics.centerMin + layoutMetrics.sideMin * 2
  const maxTotalWidth = layoutMetrics.centerMin + layoutMetrics.sideMax * 2

  if (availableTrackWidth <= minTotalWidth) {
    return Math.max(260, availableTrackWidth - layoutMetrics.sideMin * 2)
  }

  if (availableTrackWidth <= maxTotalWidth) {
    return layoutMetrics.centerMin
  }

  return availableTrackWidth - layoutMetrics.sideMax * 2
}

export function useBattleViewLayoutMetrics(options: UseBattleViewLayoutMetricsOptions) {
  const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1366)
  const battleViewWidth = ref(0)

  let battleViewResizeObserver: ResizeObserver | null = null

  function syncBattleViewLayoutMetrics(): void {
    if (typeof window !== 'undefined') {
      viewportWidth.value = window.innerWidth
    }

    const battleViewElement = options.battleViewRootRef.value

    if (!battleViewElement) {
      return
    }

    battleViewWidth.value = battleViewElement.getBoundingClientRect().width
  }

  onMounted(() => {
    syncBattleViewLayoutMetrics()

    if (typeof window === 'undefined') {
      return
    }

    window.addEventListener('resize', syncBattleViewLayoutMetrics)

    if (typeof ResizeObserver === 'undefined') {
      return
    }

    battleViewResizeObserver = new ResizeObserver(() => {
      syncBattleViewLayoutMetrics()
    })

    if (options.battleViewRootRef.value) {
      battleViewResizeObserver.observe(options.battleViewRootRef.value)
    }
  })

  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', syncBattleViewLayoutMetrics)
    }

    if (!battleViewResizeObserver) {
      return
    }

    battleViewResizeObserver.disconnect()
    battleViewResizeObserver = null
  })

  const effectiveBattleViewWidth = computed(() => {
    return battleViewWidth.value > 0 ? battleViewWidth.value : viewportWidth.value
  })

  const commandPanelWidthPx = computed(() => {
    const baseClassicWidth = resolveClassicCommandPanelBaseWidth(
      effectiveBattleViewWidth.value,
      viewportWidth.value,
    )

    const nextWidth = baseClassicWidth + options.commandPanelWidthOffset.value

    return clampWidth(
      nextWidth,
      options.commandPanelWidthConfig.minPx,
      options.commandPanelWidthConfig.maxPx,
    )
  })

  const battleViewStyleVars = computed<Record<string, string>>(() => {
    return {
      '--battle-command-panel-width': `${Math.round(commandPanelWidthPx.value)}px`,
      '--battle-side-drawer-animation-ms': `${options.sideDrawersConfig.animationMs}ms`,
      '--battle-side-drawer-mobile-width': `min(${options.sideDrawersConfig.mobileViewportWidthPercent}vw, ${options.sideDrawersConfig.mobileMaxWidthPx}px)`,
    }
  })

  return {
    viewportWidth,
    battleViewWidth,
    commandPanelWidthPx,
    battleViewStyleVars,
    syncBattleViewLayoutMetrics,
  }
}
