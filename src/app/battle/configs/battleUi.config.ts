import {
  MAX_TIME_SCALE,
  MIN_TIME_SCALE,
} from '@/domain/battle/constants'
import type { BattlePhase } from '@/domain/battle/enums'
import type { SkillId } from '@/domain/battle/types'

export type BattleControlAction =
  | 'start'
  | 'stop'
  | 'restart'
  | 'togglePause'
  | 'step'
  | 'timeScaleDown'
  | 'timeScaleUp'
  | 'toggleSlowMotion'

export interface BattleControlContext {
  phase: BattlePhase
  isPaused: boolean
  timeScale: number
}

export interface BattleControlItem {
  id: string
  action: BattleControlAction
  labelKey: string
  order: number
  visible?: (context: BattleControlContext) => boolean
  disabledWhen?: (context: BattleControlContext) => boolean
}

export type BattleDebugToolAction =
  | 'openStatusApplier'
  | 'openStatusEditor'
  | 'openStatModifier'

export interface BattleDebugToolContext {
  phase: BattlePhase
  isPaused: boolean
}

export interface BattleDebugToolItem {
  id: string
  action: BattleDebugToolAction
  emoji: string
  labelKey: string
  order: number
  visible?: (context: BattleDebugToolContext) => boolean
  disabledWhen?: (context: BattleDebugToolContext) => boolean
}

export interface CommandSkillFolderConfig {
  id: string
  labelKey: string
  skillIds?: SkillId[]
  tagsAny?: string[]
}

export interface CommandSkillFallbackFolderConfig {
  id: string
  labelKey: string
}

export interface CommandPanelUiConfig {
  skillOrder: 'loadout' | 'name'
  showSkillCost: boolean
  showSkillRange: boolean
  allowIssueWhenNotReady: boolean
  showOnlyWhenReady: boolean
  folders: CommandSkillFolderConfig[]
  fallbackFolder?: CommandSkillFallbackFolderConfig
}

export interface SideDrawersUiConfig {
  pcOpenEdgePx: number
  pcCloseEdgePx: number
  pcCloseDelayMs: number
  animationMs: number
  mobileMaxWidthPx: number
  mobileViewportWidthPercent: number
}

export interface CommandPanelWidthUiConfig {
  minPx: number
  maxPx: number
}

export interface BattleUiConfig {
  controls: BattleControlItem[]
  commandPanel: CommandPanelUiConfig
  sideDrawers: SideDrawersUiConfig
  commandPanelWidth: CommandPanelWidthUiConfig
  debugTools: BattleDebugToolItem[]
  log: {
    recentCount: number
  }
  slowMotion: {
    enabledTimeScale: number
    normalTimeScale: number
  }
}

export const battleUiConfig: BattleUiConfig = {
  controls: [
    {
      id: 'start',
      action: 'start',
      labelKey: 'controls.start',
      order: 10,
      disabledWhen: (context) => context.phase === 'running',
    },
    {
      id: 'stop',
      action: 'stop',
      labelKey: 'controls.stop',
      order: 20,
      disabledWhen: (context) => context.phase === 'idle',
    },
    {
      id: 'restart',
      action: 'restart',
      labelKey: 'controls.restart',
      order: 30,
      disabledWhen: (context) => context.phase === 'idle',
    },
    {
      id: 'togglePause',
      action: 'togglePause',
      labelKey: 'controls.pause',
      order: 40,
      disabledWhen: (context) => context.phase !== 'running',
    },
    {
      id: 'step',
      action: 'step',
      labelKey: 'controls.step',
      order: 50,
      disabledWhen: (context) => context.phase !== 'running' || !context.isPaused,
    },
    {
      id: 'timeScaleDown',
      action: 'timeScaleDown',
      labelKey: 'controls.timeScaleDown',
      order: 60,
      disabledWhen: (context) => context.timeScale <= MIN_TIME_SCALE,
    },
    {
      id: 'timeScaleUp',
      action: 'timeScaleUp',
      labelKey: 'controls.timeScaleUp',
      order: 70,
      disabledWhen: (context) => context.timeScale >= MAX_TIME_SCALE,
    },
    {
      id: 'toggleSlowMotion',
      action: 'toggleSlowMotion',
      labelKey: 'controls.slowMotionOn',
      order: 80,
      disabledWhen: (context) => context.phase !== 'running',
    },
  ],
  commandPanel: {
    skillOrder: 'loadout',
    showSkillCost: true,
    showSkillRange: true,
    allowIssueWhenNotReady: false,
    showOnlyWhenReady: true,
    folders: [
      {
        id: 'attack',
        labelKey: 'command.folder.attack',
        skillIds: ['basic_slash', 'fire_bolt'],
        tagsAny: ['attack'],
      },
      {
        id: 'buff',
        labelKey: 'command.folder.buff',
        tagsAny: ['buff'],
      },
      {
        id: 'debuff',
        labelKey: 'command.folder.debuff',
        tagsAny: ['debuff', 'control'],
      },
      {
        id: 'escape',
        labelKey: 'command.folder.escape',
        tagsAny: ['escape', 'move'],
      },
    ],
    fallbackFolder: {
      id: 'other',
      labelKey: 'command.folder.other',
    },
  },
  sideDrawers: {
    pcOpenEdgePx: 12,
    pcCloseEdgePx: 44,
    pcCloseDelayMs: 220,
    animationMs: 180,
    mobileMaxWidthPx: 360,
    mobileViewportWidthPercent: 78,
  },
  commandPanelWidth: {
    minPx: 280,
    maxPx: 1400,
  },
  debugTools: [
    {
      id: 'status-applier',
      action: 'openStatusApplier',
      emoji: '💉',
      labelKey: 'controls.debugStatusApplierTool',
      order: 10,
    },
    {
      id: 'status-editor',
      action: 'openStatusEditor',
      emoji: '🧪',
      labelKey: 'controls.debugStatusEditorTool',
      order: 20,
    },
    {
      id: 'stat-modifier',
      action: 'openStatModifier',
      emoji: '🛠️',
      labelKey: 'controls.debugStatModifierTool',
      order: 30,
    },
  ],
  log: {
    recentCount: 16,
  },
  slowMotion: {
    enabledTimeScale: 0.1,
    normalTimeScale: 1,
  },
}
