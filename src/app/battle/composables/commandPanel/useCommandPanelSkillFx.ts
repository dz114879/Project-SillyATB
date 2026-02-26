import {
  computed,
  ref,
} from 'vue'

import type {
  Skill,
  SkillId,
} from '@/domain/battle/types'

interface UseCommandPanelSkillFxOptions {
  resolveDisabledReason: (skillId: SkillId) => string | null
}

const TOOLTIP_WIDTH_ESTIMATE = 280
const TOOLTIP_HEIGHT_ESTIMATE = 44
const TOOLTIP_OFFSET_X = 12
const TOOLTIP_OFFSET_Y = 14
const TOOLTIP_PADDING = 8
const SHAKE_DURATION_MS = 320

export function useCommandPanelSkillFx(options: UseCommandPanelSkillFxOptions) {
  const hoveredDisabledSkillId = ref<SkillId | null>(null)
  const hoveredDisabledReason = ref<string | null>(null)
  const hoverReasonPosition = ref({ x: 0, y: 0 })
  const shakingSkillIds = ref<Set<SkillId>>(new Set())
  const shakeTimerMap = new Map<SkillId, number>()

  const canUseHoverTooltip = typeof window !== 'undefined'
    ? window.matchMedia('(hover: hover)').matches
    : false

  const hoverReasonStyle = computed(() => {
    return {
      left: `${hoverReasonPosition.value.x}px`,
      top: `${hoverReasonPosition.value.y}px`,
    }
  })

  function hideHoverReasonTooltip(): void {
    hoveredDisabledSkillId.value = null
    hoveredDisabledReason.value = null
  }

  function updateHoverReasonPosition(event: MouseEvent): void {
    if (typeof window === 'undefined') {
      return
    }

    const x = Math.min(event.clientX + TOOLTIP_OFFSET_X, window.innerWidth - TOOLTIP_WIDTH_ESTIMATE)
    const y = Math.min(event.clientY + TOOLTIP_OFFSET_Y, window.innerHeight - TOOLTIP_HEIGHT_ESTIMATE)

    hoverReasonPosition.value = {
      x: Math.max(TOOLTIP_PADDING, x),
      y: Math.max(TOOLTIP_PADDING, y),
    }
  }

  function handleSkillMouseEnter(skill: Skill, event: MouseEvent): void {
    if (!canUseHoverTooltip) {
      return
    }

    const disabledReason = options.resolveDisabledReason(skill.id)

    if (!disabledReason) {
      hideHoverReasonTooltip()
      return
    }

    hoveredDisabledSkillId.value = skill.id
    hoveredDisabledReason.value = disabledReason
    updateHoverReasonPosition(event)
  }

  function handleSkillMouseMove(skill: Skill, event: MouseEvent): void {
    if (!canUseHoverTooltip || hoveredDisabledSkillId.value !== skill.id) {
      return
    }

    updateHoverReasonPosition(event)
  }

  function handleSkillMouseLeave(skill: Skill): void {
    if (hoveredDisabledSkillId.value !== skill.id) {
      return
    }

    hideHoverReasonTooltip()
  }

  function setSkillShaking(skillId: SkillId, isShaking: boolean): void {
    const next = new Set(shakingSkillIds.value)

    if (isShaking) {
      next.add(skillId)
    } else {
      next.delete(skillId)
    }

    shakingSkillIds.value = next
  }

  function triggerSkillShake(skillId: SkillId): void {
    if (typeof window === 'undefined') {
      return
    }

    const existingTimer = shakeTimerMap.get(skillId)
    if (existingTimer) {
      window.clearTimeout(existingTimer)
    }

    setSkillShaking(skillId, false)

    window.requestAnimationFrame(() => {
      setSkillShaking(skillId, true)

      const timerId = window.setTimeout(() => {
        setSkillShaking(skillId, false)
        shakeTimerMap.delete(skillId)
      }, SHAKE_DURATION_MS)

      shakeTimerMap.set(skillId, timerId)
    })
  }

  function cleanup(): void {
    if (typeof window === 'undefined') {
      shakeTimerMap.clear()
      return
    }

    for (const timerId of shakeTimerMap.values()) {
      window.clearTimeout(timerId)
    }

    shakeTimerMap.clear()
  }

  return {
    hoveredDisabledReason,
    hoverReasonStyle,
    shakingSkillIds,
    handleSkillMouseEnter,
    handleSkillMouseMove,
    handleSkillMouseLeave,
    triggerSkillShake,
    cleanup,
  }
}
