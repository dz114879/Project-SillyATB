import { computed, type Ref } from 'vue'

import { readBooleanSetting } from '@/app/battle/configs/battleSettingsCatalog'
import {
  BATTLE_LOG_TOPIC_AI_NO_SKILL_STANDBY,
  BATTLE_LOG_TOPIC_STATUS_HIDDEN_RELATED,
} from '@/domain/battle/logTopics'
import type {
  BattleLogEntry,
  BattleRuntimeSnapshot,
} from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

interface UseBattleLogVisibilityOptions {
  runtimeSnapshot: Ref<BattleRuntimeSnapshot | null>
  settingsValues: Ref<BattleSettingsValueMap>
  recentLogLimit: number
  modalLogLimit: number
}

interface BattleLogFilterState {
  debugEnabled: boolean
  showDebugLogs: boolean
  showAiNoSkillStandby: boolean
  showHiddenStatusInfo: boolean
}

function clampLogLimit(limit: number): number {
  if (!Number.isFinite(limit)) {
    return 0
  }

  return Math.max(0, Math.floor(limit))
}

function createFilterState(settingsValues: BattleSettingsValueMap): BattleLogFilterState {
  return {
    debugEnabled: readBooleanSetting(settingsValues, 'debug.enabled', false),
    showDebugLogs: readBooleanSetting(settingsValues, 'debug.showDebugLogs', true),
    showAiNoSkillStandby: readBooleanSetting(settingsValues, 'debug.logAiNoSkillStandby', false),
    showHiddenStatusInfo: readBooleanSetting(settingsValues, 'debug.logHiddenStatusInfo', false),
  }
}

function isDebugGateOpen(filterState: BattleLogFilterState): boolean {
  return filterState.debugEnabled && filterState.showDebugLogs
}

function isLogVisible(entry: BattleLogEntry, filterState: BattleLogFilterState): boolean {
  const relatedHiddenStatus =
    entry.relatedStatusVisible === false
    || entry.topic === BATTLE_LOG_TOPIC_STATUS_HIDDEN_RELATED

  if (relatedHiddenStatus) {
    return isDebugGateOpen(filterState) && filterState.showHiddenStatusInfo
  }

  const level = entry.level ?? 'normal'

  if (level !== 'debug') {
    return true
  }

  if (!isDebugGateOpen(filterState)) {
    return false
  }

  if (entry.topic === BATTLE_LOG_TOPIC_AI_NO_SKILL_STANDBY) {
    return filterState.showAiNoSkillStandby
  }

  return true
}

function pickRecentLogs(logs: BattleLogEntry[], limit: number): BattleLogEntry[] {
  if (limit <= 0) {
    return []
  }

  if (logs.length <= limit) {
    return logs
  }

  return logs.slice(logs.length - limit)
}

export function useBattleLogVisibility(options: UseBattleLogVisibilityOptions) {
  const recentLogLimit = clampLogLimit(options.recentLogLimit)
  const modalLogLimit = clampLogLimit(options.modalLogLimit)

  const visibleLogs = computed(() => {
    const logs = options.runtimeSnapshot.value?.battleLog ?? []
    const filterState = createFilterState(options.settingsValues.value)

    return logs.filter((entry) => isLogVisible(entry, filterState))
  })

  const recentLogs = computed(() => {
    return pickRecentLogs(visibleLogs.value, recentLogLimit)
  })

  const modalLogs = computed(() => {
    const recentForModal = pickRecentLogs(visibleLogs.value, modalLogLimit)
    return [...recentForModal].reverse()
  })

  return {
    visibleLogs,
    recentLogs,
    modalLogs,
  }
}
