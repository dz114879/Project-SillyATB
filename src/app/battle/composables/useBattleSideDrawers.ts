import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
  type Ref,
} from 'vue'

import type { SideDrawersUiConfig } from '../configs/battleUi.config'

import type { BattleInteractionUiState } from '@/store/battleUiStore'

type SideDock = 'left' | 'right'

interface UseBattleSideDrawersOptions {
  uiState: Ref<BattleInteractionUiState>
  hostElementRef: Ref<HTMLElement | null>
  leftDrawerRef: Ref<HTMLElement | null>
  rightDrawerRef: Ref<HTMLElement | null>
  leftRailRef: Ref<HTMLElement | null>
  rightRailRef: Ref<HTMLElement | null>
  config: SideDrawersUiConfig
  setSideDockPinnedOpen: (side: SideDock, isOpen: boolean) => void
  setSideDockHoverOpen: (side: SideDock, isOpen: boolean) => void
  closeAllSideDocks: () => void
}

function pointInElement(element: HTMLElement | null, event: PointerEvent): boolean {
  if (!element) {
    return false
  }

  const rect = element.getBoundingClientRect()

  return event.clientX >= rect.left
    && event.clientX <= rect.right
    && event.clientY >= rect.top
    && event.clientY <= rect.bottom
}

export function useBattleSideDrawers(options: UseBattleSideDrawersOptions) {
  const desktopQuery = typeof window !== 'undefined'
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : null

  const isDesktopPointer = ref(desktopQuery?.matches ?? false)

  const closeTimerMap: Record<SideDock, ReturnType<typeof setTimeout> | null> = {
    left: null,
    right: null,
  }

  let rafId: number | null = null
  let pendingPointerEvent: PointerEvent | null = null

  function clearCloseTimer(side: SideDock): void {
    const timer = closeTimerMap[side]

    if (timer !== null) {
      clearTimeout(timer)
      closeTimerMap[side] = null
    }
  }

  function clearAllCloseTimers(): void {
    clearCloseTimer('left')
    clearCloseTimer('right')
  }

  function isSidePinnedOpen(side: SideDock): boolean {
    return side === 'left'
      ? options.uiState.value.leftDockPinnedOpen
      : options.uiState.value.rightDockPinnedOpen
  }

  function isSideHoverOpen(side: SideDock): boolean {
    return side === 'left'
      ? options.uiState.value.leftDockHoverOpen
      : options.uiState.value.rightDockHoverOpen
  }

  function setSideHoverOpen(side: SideDock, isOpen: boolean): void {
    if (isOpen && !isDesktopPointer.value) {
      return
    }

    options.setSideDockHoverOpen(side, isOpen)
  }

  function setSidePinnedOpen(side: SideDock, isOpen: boolean): void {
    if (!isDesktopPointer.value && isOpen) {
      const oppositeSide: SideDock = side === 'left' ? 'right' : 'left'
      options.setSideDockPinnedOpen(oppositeSide, false)
      options.setSideDockHoverOpen(oppositeSide, false)
    }

    options.setSideDockPinnedOpen(side, isOpen)

    if (!isOpen) {
      setSideHoverOpen(side, false)
    }
  }

  function scheduleHoverClose(side: SideDock): void {
    if (isSidePinnedOpen(side) || !isSideHoverOpen(side)) {
      return
    }

    clearCloseTimer(side)
    closeTimerMap[side] = setTimeout(() => {
      setSideHoverOpen(side, false)
      closeTimerMap[side] = null
    }, options.config.pcCloseDelayMs)
  }

  function isPointerInInteractiveArea(side: SideDock, event: PointerEvent): boolean {
    if (side === 'left') {
      return pointInElement(options.leftDrawerRef.value, event)
        || pointInElement(options.leftRailRef.value, event)
    }

    return pointInElement(options.rightDrawerRef.value, event)
      || pointInElement(options.rightRailRef.value, event)
  }

  function processPointerMove(event: PointerEvent): void {
    if (!isDesktopPointer.value) {
      return
    }

    const hostElement = options.hostElementRef.value

    if (!hostElement) {
      return
    }

    const hostRect = hostElement.getBoundingClientRect()
    const pointerInVerticalRange = event.clientY >= hostRect.top && event.clientY <= hostRect.bottom

    const leftDistance = event.clientX - hostRect.left
    const rightDistance = hostRect.right - event.clientX

    const nearLeftOpenEdge = pointerInVerticalRange
      && leftDistance >= 0
      && leftDistance <= options.config.pcOpenEdgePx

    const nearRightOpenEdge = pointerInVerticalRange
      && rightDistance >= 0
      && rightDistance <= options.config.pcOpenEdgePx

    const leftBeyondCloseEdge = leftDistance > options.config.pcCloseEdgePx
      || !pointerInVerticalRange
      || event.clientX < hostRect.left

    const rightBeyondCloseEdge = rightDistance > options.config.pcCloseEdgePx
      || !pointerInVerticalRange
      || event.clientX > hostRect.right

    const inLeftInteractiveArea = isPointerInInteractiveArea('left', event)
    const inRightInteractiveArea = isPointerInInteractiveArea('right', event)

    if (!isSidePinnedOpen('left')) {
      if (nearLeftOpenEdge || inLeftInteractiveArea) {
        clearCloseTimer('left')
        setSideHoverOpen('left', true)
      } else if (leftBeyondCloseEdge && !inLeftInteractiveArea) {
        scheduleHoverClose('left')
      }
    }

    if (!isSidePinnedOpen('right')) {
      if (nearRightOpenEdge || inRightInteractiveArea) {
        clearCloseTimer('right')
        setSideHoverOpen('right', true)
      } else if (rightBeyondCloseEdge && !inRightInteractiveArea) {
        scheduleHoverClose('right')
      }
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!isDesktopPointer.value) {
      return
    }

    pendingPointerEvent = event

    if (rafId !== null || typeof window === 'undefined') {
      return
    }

    rafId = window.requestAnimationFrame(() => {
      rafId = null

      if (!pendingPointerEvent) {
        return
      }

      processPointerMove(pendingPointerEvent)
      pendingPointerEvent = null
    })
  }

  function handlePointerLeave(): void {
    if (!isDesktopPointer.value) {
      return
    }

    scheduleHoverClose('left')
    scheduleHoverClose('right')
  }

  function toggleDrawerPinned(side: SideDock): void {
    const nextPinnedState = !isSidePinnedOpen(side)
    setSidePinnedOpen(side, nextPinnedState)
  }

  function closeAllDrawers(): void {
    clearAllCloseTimers()
    options.closeAllSideDocks()
  }

  function handleDesktopPointerModeChange(event: MediaQueryListEvent): void {
    isDesktopPointer.value = event.matches
  }

  if (desktopQuery) {
    desktopQuery.addEventListener('change', handleDesktopPointerModeChange)
  }

  watch(
    isDesktopPointer,
    (isDesktop) => {
      if (isDesktop) {
        return
      }

      clearAllCloseTimers()
      setSideHoverOpen('left', false)
      setSideHoverOpen('right', false)

      if (options.uiState.value.leftDockPinnedOpen && options.uiState.value.rightDockPinnedOpen) {
        options.setSideDockPinnedOpen('right', false)
      }
    },
    {
      immediate: true,
    },
  )

  onBeforeUnmount(() => {
    clearAllCloseTimers()

    if (rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }

    if (!desktopQuery) {
      return
    }

    desktopQuery.removeEventListener('change', handleDesktopPointerModeChange)
  })

  const isLeftDrawerOpen = computed(() => {
    return options.uiState.value.leftDockPinnedOpen
      || (isDesktopPointer.value && options.uiState.value.leftDockHoverOpen)
  })

  const isRightDrawerOpen = computed(() => {
    return options.uiState.value.rightDockPinnedOpen
      || (isDesktopPointer.value && options.uiState.value.rightDockHoverOpen)
  })

  const isAnyDrawerOpen = computed(() => {
    return isLeftDrawerOpen.value || isRightDrawerOpen.value
  })

  const shouldShowMobileBackdrop = computed(() => {
    return !isDesktopPointer.value && isAnyDrawerOpen.value
  })

  return {
    isDesktopPointer,
    isLeftDrawerOpen,
    isRightDrawerOpen,
    isAnyDrawerOpen,
    shouldShowMobileBackdrop,
    toggleDrawerPinned,
    closeAllDrawers,
    handlePointerMove,
    handlePointerLeave,
  }
}
