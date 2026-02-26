import type { LocaleMessageBundle } from '../_shared/types'

export const zhCNCore = {
  app: {
    title: 'ATB 动态时间战斗原型',
    subtitle: '可配置 UI / 文案 / 主题',
  },
  loading: {
    title: '正在准备战场资源',
    subtitle: '加载完成后将自动进入战斗界面',
    progress: '已完成 {done} / {total} 项',
    totalDuration: '累计耗时：{ms}ms',
    durationPending: '等待中',
    durationMs: '耗时：{ms}ms',
    enterBattleHint: '加载已完成，请点击按钮进入战斗页面。',
    enterBattleButton: '进入战斗',
    resourceSummary: '资源 {success}/{total}（超时 {timeout}，失败 {failure}）',
    warningDetail: '警告：{message}',
    fatalErrorHint: '存在关键资源加载失败，请检查控制台并刷新重试。',
    status: {
      pending: '等待中',
      running: '加载中',
      success: '完成',
      warning: '警告',
      error: '失败',
    },
    tasks: {
      localImages: '本地图像资源',
      remoteImages: '远程图像资源（manifest）',
      soundEffects: '音效资源（本地 + 远程）',
      reservedHint: '预留提示',
      reservedHintDetail: '预留卡片：后续可在此接入公告、活动提示或首次引导文案。',
    },
  },
  common: {
    yes: '是',
    no: '否',
    none: '无',
    unknown: '未知',
  },
} satisfies LocaleMessageBundle
