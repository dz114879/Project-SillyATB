import { defineStore } from 'pinia'
import { reactive } from 'vue'

import type {
  CharacterId,
  SkillId,
} from '@/domain/battle/types'

type SideDock = 'left' | 'right'

export interface BattleInteractionUiState {
  selectedSkillId: SkillId | null
  selectedTargetId: CharacterId | null
  isSlowMotionEnabled: boolean
  leftDockPinnedOpen: boolean
  rightDockPinnedOpen: boolean
  leftDockHoverOpen: boolean
  rightDockHoverOpen: boolean
  activeCommandFolderId: string
}

export const useBattleUiStore = defineStore('battleUi', () => {
  const uiState = reactive<BattleInteractionUiState>({
    selectedSkillId: null,
    selectedTargetId: null,
    isSlowMotionEnabled: false,
    leftDockPinnedOpen: false,
    rightDockPinnedOpen: false,
    leftDockHoverOpen: false,
    rightDockHoverOpen: false,
    activeCommandFolderId: '',
  })

  function setSelectedSkillId(skillId: SkillId | null): void {
    uiState.selectedSkillId = skillId
  }

  function setSelectedTargetId(targetId: CharacterId | null): void {
    uiState.selectedTargetId = targetId
  }

  function setSlowMotionEnabled(isEnabled: boolean): void {
    uiState.isSlowMotionEnabled = isEnabled
  }

  function setActiveCommandFolderId(folderId: string): void {
    uiState.activeCommandFolderId = folderId
  }

  function setSideDockPinnedOpen(side: SideDock, isOpen: boolean): void {
    if (side === 'left') {
      uiState.leftDockPinnedOpen = isOpen
      return
    }

    uiState.rightDockPinnedOpen = isOpen
  }

  function setSideDockHoverOpen(side: SideDock, isOpen: boolean): void {
    if (side === 'left') {
      uiState.leftDockHoverOpen = isOpen
      return
    }

    uiState.rightDockHoverOpen = isOpen
  }

  function closeAllSideDocks(): void {
    uiState.leftDockPinnedOpen = false
    uiState.rightDockPinnedOpen = false
    uiState.leftDockHoverOpen = false
    uiState.rightDockHoverOpen = false
  }

  function resetUiState(): void {
    uiState.selectedSkillId = null
    uiState.selectedTargetId = null
    uiState.isSlowMotionEnabled = false
    closeAllSideDocks()
    uiState.activeCommandFolderId = ''
  }

  return {
    uiState,
    setSelectedSkillId,
    setSelectedTargetId,
    setSlowMotionEnabled,
    setActiveCommandFolderId,
    setSideDockPinnedOpen,
    setSideDockHoverOpen,
    closeAllSideDocks,
    resetUiState,
  }
})
