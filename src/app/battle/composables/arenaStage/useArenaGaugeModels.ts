import {
  computed,
  type CSSProperties,
  type Ref,
} from 'vue'

import { GAUGE_MAX } from '@/domain/battle/constants'
import type { Character } from '@/domain/battle/types'

const RESOURCE_BAR_MIN_VISIBLE_PX = 12
const ACTION_GAUGE_MIN_VISIBLE_PX = 12
const MOVE_GAUGE_MIN_VISIBLE_PX = 6
const CAST_GAUGE_MIN_VISIBLE_PX = 10

export interface HorizontalGaugeViewModel {
  value: number
  max: number
  valueText: string
  fillWidth: string
  isZeroMax: boolean
}

export interface VerticalGaugeViewModel {
  value: number
  fillHeight: string
  valueText: string
}

export interface ActionGaugeViewModel {
  value: number
  fillHeight: string
  markerBottom: string
  valueText: string
}

export interface UseArenaGaugeModelsOptions {
  allyParticipant: Ref<Character | null>
  enemyParticipant: Ref<Character | null>
  showAllyMpGauge: Ref<boolean>
  showEnemyMpGauge: Ref<boolean>
  showAllyActionGauge: Ref<boolean>
  showEnemyActionGauge: Ref<boolean>
  showAllyMoveGauge: Ref<boolean>
  showEnemyMoveGauge: Ref<boolean>
  showAllyCastGauge: Ref<boolean>
  showEnemyCastGauge: Ref<boolean>
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function resolveHorizontalFillWidth(ratio: number, minVisiblePx: number, forceMinVisible = false): string {
  if (ratio <= 0 && !forceMinVisible) {
    return '0px'
  }

  return `max(${minVisiblePx}px, ${(ratio * 100).toFixed(2)}%)`
}

function resolveVerticalFillHeight(ratio: number, minVisiblePx: number): string {
  if (ratio <= 0) {
    return '0px'
  }

  return `max(${minVisiblePx}px, ${(ratio * 100).toFixed(2)}%)`
}

function createHpGauge(participant: Character | null): HorizontalGaugeViewModel | null {
  if (!participant) {
    return null
  }

  const max = Math.max(1, participant.computedStats.maxHP)
  const value = clamp(participant.HP, 0, max)
  const ratio = clamp(value / max, 0, 1)

  return {
    value,
    max,
    valueText: `${Math.round(value)} / ${Math.round(max)}`,
    fillWidth: resolveHorizontalFillWidth(ratio, RESOURCE_BAR_MIN_VISIBLE_PX),
    isZeroMax: false,
  }
}

function createMpGauge(participant: Character | null): HorizontalGaugeViewModel | null {
  if (!participant) {
    return null
  }

  const rawMax = participant.computedStats.maxMP
  const max = Math.max(1, rawMax)
  const value = clamp(participant.MP, 0, max)
  const isZeroMax = rawMax <= 0
  const ratio = isZeroMax ? 0 : clamp(value / max, 0, 1)

  return {
    value,
    max: Math.max(0, rawMax),
    valueText: `${Math.round(Math.max(0, participant.MP))} / ${Math.round(Math.max(0, rawMax))}`,
    fillWidth: resolveHorizontalFillWidth(ratio, RESOURCE_BAR_MIN_VISIBLE_PX, isZeroMax),
    isZeroMax,
  }
}

function createActionGauge(participant: Character | null): ActionGaugeViewModel | null {
  if (!participant) {
    return null
  }

  const value = clamp(participant.actionGauge, 0, GAUGE_MAX)
  const ratio = clamp(value / GAUGE_MAX, 0, 1)
  const markerRatio = ratio <= 0 ? 0 : clamp(ratio, 0.05, 0.95)

  return {
    value,
    fillHeight: resolveVerticalFillHeight(ratio, ACTION_GAUGE_MIN_VISIBLE_PX),
    markerBottom: `${(markerRatio * 100).toFixed(2)}%`,
    valueText: `${Math.round(value)}`,
  }
}

function createMoveGauge(participant: Character | null): VerticalGaugeViewModel | null {
  if (!participant) {
    return null
  }

  const value = clamp(participant.moveGauge, 0, GAUGE_MAX)
  const ratio = clamp(value / GAUGE_MAX, 0, 1)

  return {
    value,
    fillHeight: resolveVerticalFillHeight(ratio, MOVE_GAUGE_MIN_VISIBLE_PX),
    valueText: `${Math.round(ratio * 100)}%`,
  }
}

export function resolveCastFillWidth(castGaugeValue: number): string {
  const clampedGaugeValue = clamp(castGaugeValue, 0, GAUGE_MAX)
  const ratio = clamp(clampedGaugeValue / GAUGE_MAX, 0, 1)

  return resolveHorizontalFillWidth(ratio, CAST_GAUGE_MIN_VISIBLE_PX)
}

export function useArenaGaugeModels(options: UseArenaGaugeModelsOptions) {
  const allyHpGauge = computed(() => createHpGauge(options.allyParticipant.value))
  const enemyHpGauge = computed(() => createHpGauge(options.enemyParticipant.value))

  const allyMpGauge = computed(() => (options.showAllyMpGauge.value ? createMpGauge(options.allyParticipant.value) : null))
  const enemyMpGauge = computed(() => (options.showEnemyMpGauge.value ? createMpGauge(options.enemyParticipant.value) : null))

  const allyActionGauge = computed(() => (options.showAllyActionGauge.value ? createActionGauge(options.allyParticipant.value) : null))
  const enemyActionGauge = computed(() => (options.showEnemyActionGauge.value ? createActionGauge(options.enemyParticipant.value) : null))

  const allyMoveGauge = computed(() => (options.showAllyMoveGauge.value ? createMoveGauge(options.allyParticipant.value) : null))
  const enemyMoveGauge = computed(() => (options.showEnemyMoveGauge.value ? createMoveGauge(options.enemyParticipant.value) : null))

  const allyCastTrackVisible = computed(() => {
    return Boolean(options.allyParticipant.value)
      && options.showAllyCastGauge.value
      && options.allyParticipant.value?.chargeState === 'casting'
  })

  const enemyCastTrackVisible = computed(() => {
    return Boolean(options.enemyParticipant.value)
      && options.showEnemyCastGauge.value
      && options.enemyParticipant.value?.chargeState === 'casting'
  })

  const allyCastFillStyle = computed<CSSProperties>(() => {
    const castGaugeValue = options.allyParticipant.value?.castGauge ?? 0

    return {
      width: resolveCastFillWidth(castGaugeValue),
    }
  })

  const enemyCastFillStyle = computed<CSSProperties>(() => {
    const castGaugeValue = options.enemyParticipant.value?.castGauge ?? 0

    return {
      width: resolveCastFillWidth(castGaugeValue),
    }
  })

  return {
    allyHpGauge,
    enemyHpGauge,
    allyMpGauge,
    enemyMpGauge,
    allyActionGauge,
    enemyActionGauge,
    allyMoveGauge,
    enemyMoveGauge,
    allyCastTrackVisible,
    enemyCastTrackVisible,
    allyCastFillStyle,
    enemyCastFillStyle,
  }
}
