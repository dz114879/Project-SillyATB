import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
  type Ref,
} from 'vue'

import type { ArenaStatusViewModel } from './useArenaStatusModels'

interface UseArenaStatusTooltipOptions {
  statusMap: Ref<Map<string, ArenaStatusViewModel>>
}

const TOOLTIP_WIDTH_ESTIMATE = 380
const TOOLTIP_HEIGHT_ESTIMATE = 320
const TOOLTIP_OFFSET_X = 10
const TOOLTIP_OFFSET_Y = 10
const TOOLTIP_WINDOW_PADDING = 12
const STATUS_TRIGGER_SELECTOR = '[data-arena-status-trigger="true"]'

function normalizeTooltipPosition(x: number, y: number): { x: number, y: number } {
  if (typeof window === 'undefined') {
    return {
      x,
      y,
    }
  }

  const maxX = Math.max(TOOLTIP_WINDOW_PADDING, window.innerWidth - TOOLTIP_WIDTH_ESTIMATE - TOOLTIP_WINDOW_PADDING)
  const maxY = Math.max(TOOLTIP_WINDOW_PADDING, window.innerHeight - TOOLTIP_HEIGHT_ESTIMATE - TOOLTIP_WINDOW_PADDING)

  return {
    x: Math.min(Math.max(TOOLTIP_WINDOW_PADDING, x), maxX),
    y: Math.min(Math.max(TOOLTIP_WINDOW_PADDING, y), maxY),
  }
}

export function useArenaStatusTooltip(options: UseArenaStatusTooltipOptions) {
  const hoveredStatusKey = ref<string | null>(null)
  const focusedStatusKey = ref<string | null>(null)
  const lockedStatusKey = ref<string | null>(null)

  function resolveStatusSide(statusKey: string): 'ally' | 'enemy' {
    return statusKey.startsWith('enemy:') ? 'enemy' : 'ally'
  }

  function setTooltipPositionFromTrigger(statusKey: string, element: HTMLElement): void {
    const rect = element.getBoundingClientRect()
    const statusSide = resolveStatusSide(statusKey)

    const x = statusSide === 'enemy'
      ? rect.left - TOOLTIP_WIDTH_ESTIMATE - TOOLTIP_OFFSET_X
      : rect.right + TOOLTIP_OFFSET_X

    setTooltipPositionByPoint(x, rect.bottom + TOOLTIP_OFFSET_Y)
  }
  const isShiftPressed = ref(false)
  const isDetailPinned = ref(false)
  const tooltipPosition = ref({
    x: TOOLTIP_WINDOW_PADDING,
    y: TOOLTIP_WINDOW_PADDING,
  })

  const tooltipElement = ref<HTMLElement | null>(null)
  const tooltipId = `battle-status-tooltip-${Math.random().toString(36).slice(2, 10)}`

  const activeStatusKey = computed(() => {
    return lockedStatusKey.value ?? hoveredStatusKey.value ?? focusedStatusKey.value
  })

  const activeStatus = computed(() => {
    if (!activeStatusKey.value) {
      return null
    }

    return options.statusMap.value.get(activeStatusKey.value) ?? null
  })

  const isTooltipVisible = computed(() => {
    return Boolean(activeStatus.value)
  })

  const shouldShowDetail = computed(() => {
    if (!activeStatus.value?.hasDetailDescription) {
      return false
    }

    return isShiftPressed.value || isDetailPinned.value
  })

  const shouldShowShiftHint = computed(() => {
    return Boolean(activeStatus.value?.hasDetailDescription) && !shouldShowDetail.value
  })

  const tooltipStyle = computed<CSSProperties>(() => {
    return {
      left: `${tooltipPosition.value.x}px`,
      top: `${tooltipPosition.value.y}px`,
    }
  })

  function setTooltipPositionByPoint(x: number, y: number): void {
    tooltipPosition.value = normalizeTooltipPosition(x, y)
  }

  function closeTooltip(): void {
    hoveredStatusKey.value = null
    focusedStatusKey.value = null
    lockedStatusKey.value = null
    isDetailPinned.value = false
  }

  function onStatusMouseEnter(statusKey: string, event: MouseEvent): void {
    hoveredStatusKey.value = statusKey

    if (lockedStatusKey.value) {
      return
    }

    if (event.currentTarget instanceof HTMLElement) {
      setTooltipPositionFromTrigger(statusKey, event.currentTarget)
    }
  }

  function onStatusMouseMove(statusKey: string, event: MouseEvent): void {
    if (hoveredStatusKey.value !== statusKey || lockedStatusKey.value) {
      return
    }

    if (!(event.currentTarget instanceof HTMLElement)) {
      return
    }

    setTooltipPositionFromTrigger(statusKey, event.currentTarget)
  }

  function onStatusMouseLeave(statusKey: string): void {
    if (hoveredStatusKey.value === statusKey) {
      hoveredStatusKey.value = null
    }

    if (!lockedStatusKey.value && !focusedStatusKey.value) {
      isDetailPinned.value = false
    }
  }

  function onStatusClick(statusKey: string, event: MouseEvent | KeyboardEvent): void {
    const triggerElement = event.currentTarget instanceof HTMLElement ? event.currentTarget : null

    if (lockedStatusKey.value === statusKey) {
      closeTooltip()
      return
    }

    lockedStatusKey.value = statusKey
    hoveredStatusKey.value = statusKey
    focusedStatusKey.value = statusKey
    isDetailPinned.value = false

    if (triggerElement instanceof HTMLElement) {
      setTooltipPositionFromTrigger(statusKey, triggerElement)
    }
  }

  function onStatusFocus(statusKey: string, event: FocusEvent): void {
    focusedStatusKey.value = statusKey

    const triggerElement = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
    if (triggerElement && !lockedStatusKey.value) {
      setTooltipPositionFromTrigger(statusKey, triggerElement)
    }
  }

  function onStatusBlur(statusKey: string): void {
    if (focusedStatusKey.value === statusKey) {
      focusedStatusKey.value = null
    }

    if (!lockedStatusKey.value && !hoveredStatusKey.value) {
      isDetailPinned.value = false
    }
  }

  function onStatusKeydown(statusKey: string, event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onStatusClick(statusKey, event)
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      closeTooltip()

      if (event.currentTarget instanceof HTMLElement) {
        event.currentTarget.blur()
      }
    }
  }

  function onDetailToggleClick(): void {
    if (!activeStatus.value?.hasDetailDescription) {
      return
    }

    isDetailPinned.value = true
  }

  function onGlobalPointerDown(event: PointerEvent): void {
    if (!isTooltipVisible.value) {
      return
    }

    const target = event.target
    if (!(target instanceof Node)) {
      return
    }

    if (tooltipElement.value?.contains(target)) {
      return
    }

    if (target instanceof Element && target.closest(STATUS_TRIGGER_SELECTOR)) {
      return
    }

    closeTooltip()
  }

  function onGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Shift') {
      isShiftPressed.value = true
      return
    }

    if (event.key === 'Escape') {
      closeTooltip()
    }
  }

  function onGlobalKeyup(event: KeyboardEvent): void {
    if (event.key === 'Shift') {
      isShiftPressed.value = false
    }
  }

  function isStatusActive(statusKey: string): boolean {
    return activeStatusKey.value === statusKey
  }

  function isStatusLocked(statusKey: string): boolean {
    return lockedStatusKey.value === statusKey
  }

  watch(activeStatusKey, (nextKey, previousKey) => {
    if (nextKey !== previousKey) {
      isDetailPinned.value = false
    }
  })

  watch(options.statusMap, (nextStatusMap) => {
    if (hoveredStatusKey.value && !nextStatusMap.has(hoveredStatusKey.value)) {
      hoveredStatusKey.value = null
    }

    if (focusedStatusKey.value && !nextStatusMap.has(focusedStatusKey.value)) {
      focusedStatusKey.value = null
    }

    if (lockedStatusKey.value && !nextStatusMap.has(lockedStatusKey.value)) {
      lockedStatusKey.value = null
    }

    if (!activeStatusKey.value) {
      isDetailPinned.value = false
    }
  })

  onMounted(() => {
    document.addEventListener('pointerdown', onGlobalPointerDown, true)
    document.addEventListener('keydown', onGlobalKeydown)
    document.addEventListener('keyup', onGlobalKeyup)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onGlobalPointerDown, true)
    document.removeEventListener('keydown', onGlobalKeydown)
    document.removeEventListener('keyup', onGlobalKeyup)
  })

  return {
    tooltipId,
    tooltipElement,
    tooltipStyle,
    activeStatus,
    isTooltipVisible,
    shouldShowDetail,
    shouldShowShiftHint,
    isStatusActive,
    isStatusLocked,
    onStatusMouseEnter,
    onStatusMouseMove,
    onStatusMouseLeave,
    onStatusClick,
    onStatusFocus,
    onStatusBlur,
    onStatusKeydown,
    onDetailToggleClick,
  }
}
