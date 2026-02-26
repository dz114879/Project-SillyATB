import type { LocaleMessageBundle } from '../_shared/types'

export const zhCNSettings = {
  settings: {
    title: '界面设置',
    locale: '语言',
    theme: '主题',
    layoutMode: '布局模式',
    commandPanelWidthOffset: '指令面板宽度偏移',
    commandPanelVisibility: '指令面板显示',
    gaugeStyle: '槽位样式',
    autoSlowMotionMode: '自动子弹时间模式',
    autoSlowMotionMaxDuration: '自动子弹时间最大持续',
    commandPanelWidthOffsetHint: '在旧布局公式宽度基础上做微调（单位：px）',
    commandPanelWidthOffsetValue: '{value}px',
    commandPanelVisibilityOption: {
      always: '持续显示',
      ready: '仅行动槽满时显示',
    },
    gaugeStyleOption: {
      bar: '条状',
      doubleRing: '双圆环',
    },
    layoutModeOption: {
      immersive: '沉浸布局（抽屉覆盖）',
      classic: '经典布局（三列）',
    },
    autoSlowMotionModeOption: {
      off: '关闭',
      untilCast: '直到施放技能',
      untilCastOrTimeout: '直到施放技能或超时',
    },
    autoSlowMotionMaxDurationOption: {
      tick10: '10 tick',
      tick20: '20 tick',
      tick30: '30 tick',
    },
    toggle: '设置',
    open: '展开',
    close: '收起',
    localeOption: {
      'zh-CN': '简体中文',
      'en-US': 'English',
    },
    themeOption: {
      default: '默认主题',
      dark: '暗色主题',
    },
    hotkey: {
      unbound: '未绑定',
      pressAnyKey: '请按下任意按键进行绑定',
      waitingForKey: '等待录入按键…',
      clearBinding: '清空绑定',
      addBlacklistKey: '添加黑名单按键',
      blacklistEmpty: '黑名单为空',
      invalidCode: '无法识别按键：{key}',
      blockedByBlacklist: '按键 {key} 在黑名单中，无法绑定',
      boundHint: '已绑定按键：{key}',
      unboundHint: '已清空该快捷键绑定',
      conflictHint: '按键 {key} 已从 {replaced} 自动解绑，并绑定到当前动作',
      clearedByConflictHint: '该绑定已被“{by}”覆盖并自动清空',
      blacklistAdded: '已添加黑名单按键：{key}',
      blacklistAlreadyExists: '按键 {key} 已在黑名单中',
      blacklistUpdatedHint: '黑名单已更新（共 {count} 个按键）',
      blacklistClearedHint: '黑名单已清空',
    },
  },
} satisfies LocaleMessageBundle
