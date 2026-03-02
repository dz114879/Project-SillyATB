import {
  computed,
  onBeforeUnmount,
  onMounted,
  type Ref,
} from 'vue'

import {
  TARGET_RANGE_STEP,
} from '@/domain/battle/constants'

import type { BattlePhase } from '@/domain/battle/enums'
import type {
  Character,
  IssueCommandPayload,
  SkillId,
} from '@/domain/battle/types'
import type { BattleSettingsValueMap } from '@/domain/settings/types'

import {
  readStringSetting,
} from '../configs/battleSettingsCatalog'
import type {
  BattleControlAction,
  CommandPanelUiConfig,
} from '../configs/battleUi.config'
import { executeCommandForSkill } from './commandPanel/useCommandExecution'
import type {
  RuntimeCommandValidator,
} from './skillAvailability'
import type { UseI18nResult } from '../useI18n'
import {
  isEditableEventTarget,
  normalizeKeyCode,
  parseHotkeyList,
} from '../hotkeys/hotkeyBinding'

type HotkeyAction =
  | { type: 'togglePause' }
  | { type: 'castSelectedSkill' }
  | { type: 'switchFolder', folderId: string }
  | { type: 'openSettings' }
  | { type: 'openLogs' }
  | { type: 'adjustAllyTargetRange', delta: number }

interface UseBattleHotkeysOptions {
  settingsValues: Ref<BattleSettingsValueMap>
  openOverlayByHotkey: (type: 'settings' | 'logs') => void
  adjustAllyTargetRangeByDelta: (delta: number) => void
  isOverlayOpen: Ref<boolean>
  player: Ref<Character | null>
  participants: Ref<Character[]>
  phase: Ref<BattlePhase>
  isPaused: Ref<boolean>
  selectedSkillId: Ref<SkillId | null>
  commandPanelConfig: CommandPanelUiConfig
  setSelectedTargetId: (targetId: number | null) => void
  setActiveCommandFolderId: (folderId: string) => void
  forceOpenCommandPanel: () => void
  handleControlAction: (action: BattleControlAction) => void
  issueCommand: (payload: IssueCommandPayload) => void
  appendSystemLog: (message: string) => void
  getValidateCommand?: () => RuntimeCommandValidator | undefined
  t: UseI18nResult['t']
}

function normalizeHotkeySettingValue(values: BattleSettingsValueMap, settingId: string): string {
  const rawValue = readStringSetting(values, settingId, '')
  const normalized = normalizeKeyCode(rawValue, false)
  return normalized ?? ''
}

export function useBattleHotkeys(options: UseBattleHotkeysOptions) {
  const blacklistSet = computed(() => {
    return new Set(parseHotkeyList(readStringSetting(options.settingsValues.value, 'hotkey.blacklist', '')))
  })

  const hotkeyActionMap = computed(() => {
    const nextMap = new Map<string, HotkeyAction>()

    const togglePauseCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.togglePause')
    if (togglePauseCode && !blacklistSet.value.has(togglePauseCode)) {
      nextMap.set(togglePauseCode, { type: 'togglePause' })
    }

    const castSelectedSkillCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.castSelectedSkill')
    if (castSelectedSkillCode && !blacklistSet.value.has(castSelectedSkillCode)) {
      nextMap.set(castSelectedSkillCode, { type: 'castSelectedSkill' })
    }

    options.commandPanelConfig.folders.forEach((folder) => {
      const code = normalizeHotkeySettingValue(options.settingsValues.value, `hotkey.folder.${folder.id}`)

      if (!code || blacklistSet.value.has(code)) {
        return
      }

      nextMap.set(code, {
        type: 'switchFolder',
        folderId: folder.id,
      })
    })

    const openSettingsCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.openSettings')
    if (openSettingsCode && !blacklistSet.value.has(openSettingsCode)) {
      nextMap.set(openSettingsCode, { type: 'openSettings' })
    }

    const openLogsCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.openLogs')
    if (openLogsCode && !blacklistSet.value.has(openLogsCode)) {
      nextMap.set(openLogsCode, { type: 'openLogs' })
    }

    const targetRangeIncreaseCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.allyTargetRangeIncrease')
    if (targetRangeIncreaseCode && !blacklistSet.value.has(targetRangeIncreaseCode)) {
      nextMap.set(targetRangeIncreaseCode, { type: 'adjustAllyTargetRange', delta: TARGET_RANGE_STEP })
    }

    const targetRangeDecreaseCode = normalizeHotkeySettingValue(options.settingsValues.value, 'hotkey.allyTargetRangeDecrease')
    if (targetRangeDecreaseCode && !blacklistSet.value.has(targetRangeDecreaseCode)) {
      nextMap.set(targetRangeDecreaseCode, { type: 'adjustAllyTargetRange', delta: -TARGET_RANGE_STEP })
    }

    return nextMap
  })

  function handleCastSelectedSkill(): void {
    const selectedSkillId = options.selectedSkillId.value

    if (!selectedSkillId) {
      options.appendSystemLog(options.t('hints.noSelectedSkill'))
      return
    }

    const player = options.player.value

    if (!player) {
      options.appendSystemLog(options.t('hints.noPlayer'))
      return
    }

    const selectedSkill = player.skillList.find((skill) => skill.id === selectedSkillId)

    if (!selectedSkill) {
      options.appendSystemLog(options.t('hints.skillNotFound'))
      return
    }

    const executionResult = executeCommandForSkill(selectedSkill, {
      player,
      participants: options.participants.value,
      phase: options.phase.value,
      isPaused: options.isPaused.value,
      allowIssueWhenNotReady: options.commandPanelConfig.allowIssueWhenNotReady,
      validateCommand: options.getValidateCommand?.(),
      t: options.t,
    })

    options.setSelectedTargetId(executionResult.selectedTargetId)

    if (!executionResult.success || !executionResult.issuePayload) {
      options.appendSystemLog(executionResult.hintMessage ?? options.t('common.unknown'))
      return
    }

    if (executionResult.fallbackMessage) {
      options.appendSystemLog(executionResult.fallbackMessage)
    }

    options.issueCommand(executionResult.issuePayload)
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (options.isOverlayOpen.value || event.repeat) {
      return
    }

    if (isEditableEventTarget(event.target) || isEditableEventTarget(document.activeElement)) {
      return
    }

    const keyCode = normalizeKeyCode(event.code, false)

    if (!keyCode || blacklistSet.value.has(keyCode)) {
      return
    }

    const action = hotkeyActionMap.value.get(keyCode)

    if (!action) {
      return
    }

    event.preventDefault()

    if (action.type === 'togglePause') {
      options.handleControlAction('togglePause')
      return
    }

    if (action.type === 'openSettings') {
      options.openOverlayByHotkey('settings')
      return
    }

    if (action.type === 'openLogs') {
      options.openOverlayByHotkey('logs')
      return
    }

    if (action.type === 'adjustAllyTargetRange') {
      options.adjustAllyTargetRangeByDelta(action.delta)
      return
    }

    if (action.type === 'switchFolder') {
      options.setActiveCommandFolderId(action.folderId)
      options.forceOpenCommandPanel()
      return
    }

    handleCastSelectedSkill()
  }

  onMounted(() => {
    window.addEventListener('keydown', handleWindowKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleWindowKeydown)
  })
}
