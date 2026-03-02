import {
  computed,
  ref,
  watch,
  type Ref,
} from 'vue'

import type { BattlePhase } from '@/domain/battle/enums'
import type {
  BattleRuntimeSnapshot,
  Character,
} from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import { battleUiConfig } from '../configs/battleUi.config'
import {
  readBooleanSetting,
  readNumberSetting,
  readStringSetting,
  getSettingDefinition,
} from '../configs/battleSettingsCatalog'
import { hasAvailableSkill } from './skillAvailability'
import { BULLET_TIME_DEFAULTS, BULLET_TIME_SETTING_IDS } from '@/mods/builtInMods/bulletTime/settings'

interface BattleAutoSlowMotionUiState {
  isSlowMotionEnabled: boolean
}

interface UseBattleAutoSlowMotionOptions {
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
  timeScale: Ref<number>
  uiState: Ref<BattleAutoSlowMotionUiState>
  settingsValues: Ref<BattleSettingsValueMap>
  runtimeSnapshot: Ref<BattleRuntimeSnapshot | null>
  allyParticipant: Ref<Character | null>
  participants: Ref<Character[]>
  setTimeScale: (nextTimeScale: number) => void
  appendSystemLog: (message: string) => void
}

function resolveAutoBulletTimeMode(value: string): 'untilCast' | 'untilCastOrTimeout' {
  if (value === 'untilCastOrTimeout') {
    return 'untilCastOrTimeout'
  }

  return 'untilCast'
}

export function useBattleAutoSlowMotion(options: UseBattleAutoSlowMotionOptions) {
  const isAutoSessionActive = ref(false)
  const autoSessionStartTick = ref<number | null>(null)
  const preAutoTimeScale = ref(options.timeScale.value)
  const previousAllyChargeState = ref<Character['chargeState'] | null>(null)

  const currentTick = computed(() => options.runtimeSnapshot.value?.currentTick ?? 0)

  const isBulletTimeModRegistered = getSettingDefinition(BULLET_TIME_SETTING_IDS.enabled) !== null

  const isBulletTimeAllowed = computed(() => {
    if (!isBulletTimeModRegistered) {
      return false
    }

    return readBooleanSetting(
      options.settingsValues.value,
      BULLET_TIME_SETTING_IDS.enabled,
      BULLET_TIME_DEFAULTS.enabled,
    )
  })

  const isAutoBulletTimeEnabled = computed(() => {
    if (!isBulletTimeAllowed.value) {
      return false
    }

    return readBooleanSetting(
      options.settingsValues.value,
      BULLET_TIME_SETTING_IDS.autoWhenReady,
      BULLET_TIME_DEFAULTS.autoWhenReady,
    )
  })

  const autoBulletTimeMode = computed<'untilCast' | 'untilCastOrTimeout'>(() => {
    const rawMode = readStringSetting(
      options.settingsValues.value,
      BULLET_TIME_SETTING_IDS.autoMode,
      BULLET_TIME_DEFAULTS.autoMode,
    )

    return resolveAutoBulletTimeMode(rawMode)
  })

  const autoBulletTimeMaxDurationTick = computed(() => {
    return Math.max(
      1,
      Math.round(
        readNumberSetting(
          options.settingsValues.value,
          BULLET_TIME_SETTING_IDS.autoMaxDurationTick,
          BULLET_TIME_DEFAULTS.autoMaxDurationTick,
        ),
      ),
    )
  })

  const hasAllyAvailableSkill = computed(() => {
    return hasAvailableSkill({
      player: options.allyParticipant.value,
      participants: options.participants.value,
      phase: options.phase.value,
      isPaused: options.isPaused.value,
      allowIssueWhenNotReady: battleUiConfig.commandPanel.allowIssueWhenNotReady,
    })
  })

  function stopAutoSession(restoreTimeScale: boolean, reason?: 'cast' | 'timeout'): void {
    if (!isAutoSessionActive.value) {
      return
    }

    isAutoSessionActive.value = false
    autoSessionStartTick.value = null

    if (restoreTimeScale) {
      options.setTimeScale(preAutoTimeScale.value)
    }

    if (reason === 'cast') {
      options.appendSystemLog('自动子弹时间已退出：施放技能。')
      return
    }

    if (reason === 'timeout') {
      options.appendSystemLog('自动子弹时间已退出：达到最大持续时间。')
    }
  }

  function startAutoSession(): void {
    if (isAutoSessionActive.value || !isAutoBulletTimeEnabled.value) {
      return
    }

    preAutoTimeScale.value = options.timeScale.value
    autoSessionStartTick.value = currentTick.value
    isAutoSessionActive.value = true

    options.setTimeScale(battleUiConfig.slowMotion.enabledTimeScale)
    options.appendSystemLog('自动子弹时间已启用。')
  }

  watch(
    [
      () => options.phase.value,
      () => options.isPaused.value,
      () => options.timeScale.value,
      () => options.uiState.value.isSlowMotionEnabled,
      () => isBulletTimeAllowed.value,
      () => isAutoBulletTimeEnabled.value,
      () => autoBulletTimeMode.value,
      () => autoBulletTimeMaxDurationTick.value,
      () => options.runtimeSnapshot.value?.currentTick ?? 0,
      () => options.allyParticipant.value?.id ?? null,
      () => options.allyParticipant.value?.chargeState ?? null,
      () => options.allyParticipant.value?.isDefeated ?? false,
      () => hasAllyAvailableSkill.value,
    ],
    () => {
      const ally = options.allyParticipant.value
      const currentChargeState = ally?.chargeState ?? null

      if (options.uiState.value.isSlowMotionEnabled) {
        stopAutoSession(false)
        previousAllyChargeState.value = currentChargeState
        return
      }

      const shouldForceExit =
        options.phase.value !== 'running'
        || options.isPaused.value
        || !ally
        || ally.isDefeated
        || !isBulletTimeAllowed.value
        || !isAutoBulletTimeEnabled.value

      if (shouldForceExit) {
        stopAutoSession(true)
        previousAllyChargeState.value = currentChargeState
        return
      }

      if (isAutoSessionActive.value) {
        const hasLeftReady = ally.chargeState !== 'ready'
        const isTimeoutMode = autoBulletTimeMode.value === 'untilCastOrTimeout'
        const timeoutReached =
          isTimeoutMode
          && autoSessionStartTick.value !== null
          && currentTick.value - autoSessionStartTick.value >= autoBulletTimeMaxDurationTick.value

        if (hasLeftReady || timeoutReached) {
          stopAutoSession(true, hasLeftReady ? 'cast' : 'timeout')
        }
      }

      const hasBecameReady =
        previousAllyChargeState.value !== null
        && previousAllyChargeState.value !== 'ready'
        && currentChargeState === 'ready'

      if (!isAutoSessionActive.value && hasBecameReady && hasAllyAvailableSkill.value) {
        startAutoSession()
      }

      previousAllyChargeState.value = currentChargeState
    },
    {
      immediate: true,
    },
  )

  return {
    isAutoSessionActive,
    autoSessionStartTick,
  }
}
