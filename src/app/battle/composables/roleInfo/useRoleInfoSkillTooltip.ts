import {
  computed,
  ref,
} from 'vue'

import type { RoleInfoSkillViewModel } from './useRoleInfoSkillAvailability'

const TOOLTIP_WIDTH_ESTIMATE = 360
const TOOLTIP_HEIGHT_ESTIMATE = 220
const TOOLTIP_OFFSET_X = 14
const TOOLTIP_OFFSET_Y = 16
const TOOLTIP_PADDING = 8

export function useRoleInfoSkillTooltip() {
  const activeSkill = ref<RoleInfoSkillViewModel | null>(null)
  const tooltipPosition = ref({
    x: 0,
    y: 0,
  })

  const canUseHoverTooltip = typeof window !== 'undefined'
    ? window.matchMedia('(hover: hover)').matches
    : false

  const isTooltipVisible = computed(() => {
    return activeSkill.value !== null
  })

  const tooltipStyle = computed(() => {
    return {
      left: `${tooltipPosition.value.x}px`,
      top: `${tooltipPosition.value.y}px`,
    }
  })

  function hideTooltip(): void {
    activeSkill.value = null
  }

  function updateTooltipPosition(event: MouseEvent): void {
    if (typeof window === 'undefined') {
      return
    }

    const rawX = event.clientX + TOOLTIP_OFFSET_X
    const rawY = event.clientY + TOOLTIP_OFFSET_Y
    const maxX = window.innerWidth - TOOLTIP_WIDTH_ESTIMATE - TOOLTIP_PADDING
    const maxY = window.innerHeight - TOOLTIP_HEIGHT_ESTIMATE - TOOLTIP_PADDING

    tooltipPosition.value = {
      x: Math.max(TOOLTIP_PADDING, Math.min(rawX, maxX)),
      y: Math.max(TOOLTIP_PADDING, Math.min(rawY, maxY)),
    }
  }

  function handleSkillMouseEnter(skillItem: RoleInfoSkillViewModel, event: MouseEvent): void {
    if (!canUseHoverTooltip) {
      return
    }

    activeSkill.value = skillItem
    updateTooltipPosition(event)
  }

  function handleSkillMouseMove(event: MouseEvent): void {
    if (!canUseHoverTooltip || !activeSkill.value) {
      return
    }

    updateTooltipPosition(event)
  }

  function handleSkillMouseLeave(): void {
    hideTooltip()
  }

  return {
    activeSkill,
    isTooltipVisible,
    tooltipStyle,
    handleSkillMouseEnter,
    handleSkillMouseMove,
    handleSkillMouseLeave,
    hideTooltip,
  }
}
