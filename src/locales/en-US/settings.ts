import type { LocaleMessageBundle } from '../_shared/types'

export const enUSSettings = {
  settings: {
    title: 'View Settings',
    locale: 'Locale',
    theme: 'Theme',
    layoutMode: 'Layout Mode',
    commandPanelWidthOffset: 'Command Panel Width Offset',
    commandPanelVisibility: 'Command Panel Visibility',
    gaugeStyle: 'Gauge Style',
    autoSlowMotionMode: 'Auto Slow Motion Mode',
    autoSlowMotionMaxDuration: 'Auto Slow Motion Max Duration',
    commandPanelWidthOffsetHint: 'Fine tune width based on the classic-layout baseline (px)',
    commandPanelWidthOffsetValue: '{value}px',
    commandPanelVisibilityOption: {
      always: 'Always',
      ready: 'Ready-only',
    },
    gaugeStyleOption: {
      bar: 'Bar',
      doubleRing: 'Double Ring',
    },
    layoutModeOption: {
      immersive: 'Immersive (overlay drawers)',
      classic: 'Classic (three columns)',
    },
    autoSlowMotionModeOption: {
      off: 'Off',
      untilCast: 'Until Cast',
      untilCastOrTimeout: 'Until Cast or Timeout',
    },
    autoSlowMotionMaxDurationOption: {
      tick10: '10 tick',
      tick20: '20 tick',
      tick30: '30 tick',
    },
    toggle: 'Settings',
    open: 'Open',
    close: 'Close',
    localeOption: {
      'zh-CN': 'Simplified Chinese',
      'en-US': 'English',
    },
    themeOption: {
      default: 'Default Theme',
      dark: 'Dark Theme',
    },
    hotkey: {
      unbound: 'Unbound',
      pressAnyKey: 'Press any key to bind',
      waitingForKey: 'Listening for key…',
      clearBinding: 'Clear Binding',
      addBlacklistKey: 'Add Blacklist Key',
      blacklistEmpty: 'Blacklist is empty',
      invalidCode: 'Unrecognized key code: {key}',
      blockedByBlacklist: 'Key {key} is blacklisted and cannot be bound',
      boundHint: 'Bound key: {key}',
      unboundHint: 'Binding cleared',
      conflictHint: 'Key {key} was unbound from {replaced} and reassigned to this action',
      clearedByConflictHint: 'This binding was cleared because “{by}” took the same key',
      blacklistAdded: 'Added {key} to blacklist',
      blacklistAlreadyExists: 'Key {key} is already in blacklist',
      blacklistUpdatedHint: 'Blacklist updated ({count} keys)',
      blacklistClearedHint: 'Blacklist cleared',
    },
  },
} satisfies LocaleMessageBundle
