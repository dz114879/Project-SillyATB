import {
  computed,
  ref,
  type CSSProperties,
  type Ref,
} from 'vue'

import type { HorizontalGaugeViewModel } from './useArenaGaugeModels'

export type ResourceType = 'hp' | 'mp'

interface ResourceTooltipState {
  visible: boolean
  type: ResourceType
  value: number
  max: number
  x: number
  y: number
}

export interface UseArenaResourceTooltipOptions {
  hpLabel: Ref<string>
  mpLabel: Ref<string>
}

const RESOURCE_TOOLTIP_OFFSET_PX = 14
const RESOURCE_TOOLTIP_WIDTH_PX = 172
const RESOURCE_TOOLTIP_HEIGHT_PX = 64
const RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX = 8

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeTooltipPoint(event: MouseEvent): { x: number, y: number } {
  if (typeof window === 'undefined') {
    return {
      x: RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX,
      y: RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX,
    }
  }

  const maxLeft = window.innerWidth - RESOURCE_TOOLTIP_WIDTH_PX - RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX
  const maxTop = window.innerHeight - RESOURCE_TOOLTIP_HEIGHT_PX - RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX
  const left = event.clientX + RESOURCE_TOOLTIP_OFFSET_PX
  const top = event.clientY + RESOURCE_TOOLTIP_OFFSET_PX

  return {
    x: clamp(left, RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX, maxLeft),
    y: clamp(top, RESOURCE_TOOLTIP_VIEWPORT_PADDING_PX, maxTop),
  }
}

export function useArenaResourceTooltip(options: UseArenaResourceTooltipOptions) {
  const resourceTooltipState = ref<ResourceTooltipState>({
    visible: false,
    type: 'hp',
    value: 0,
    max: 0,
    x: 0,
    y: 0,
  })

  const resourceTooltipStyle = computed<CSSProperties>(() => {
    return {
      left: `${resourceTooltipState.value.x}px`,
      top: `${resourceTooltipState.value.y}px`,
    }
  })

  const resourceTooltipLabel = computed(() => {
    return resourceTooltipState.value.type === 'hp' ? options.hpLabel.value : options.mpLabel.value
  })

  const resourceTooltipValueText = computed(() => {
    const value = Math.round(Math.max(0, resourceTooltipState.value.value))
    const max = Math.round(Math.max(0, resourceTooltipState.value.max))

    return `${value} / ${max}`
  })

  function updateResourceTooltipData(type: ResourceType, gauge: HorizontalGaugeViewModel): void {
    resourceTooltipState.value.type = type
    resourceTooltipState.value.value = gauge.value
    resourceTooltipState.value.max = gauge.max
  }

  function updateResourceTooltipPosition(event: MouseEvent): void {
    const point = normalizeTooltipPoint(event)
    resourceTooltipState.value.x = point.x
    resourceTooltipState.value.y = point.y
  }

  function handleResourceHoverStart(type: ResourceType, gauge: HorizontalGaugeViewModel, event: MouseEvent): void {
    updateResourceTooltipData(type, gauge)
    updateResourceTooltipPosition(event)
    resourceTooltipState.value.visible = true
  }

  function handleResourceHoverMove(type: ResourceType, gauge: HorizontalGaugeViewModel, event: MouseEvent): void {
    if (!resourceTooltipState.value.visible) {
      handleResourceHoverStart(type, gauge, event)
      return
    }

    updateResourceTooltipData(type, gauge)
    updateResourceTooltipPosition(event)
  }

  function handleResourceHoverEnd(): void {
    resourceTooltipState.value.visible = false
  }

  return {
    resourceTooltipState,
    resourceTooltipStyle,
    resourceTooltipLabel,
    resourceTooltipValueText,
    handleResourceHoverStart,
    handleResourceHoverMove,
    handleResourceHoverEnd,
  }
}
