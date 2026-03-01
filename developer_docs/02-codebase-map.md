# 02. 代码地图

## 1. 快速入口（任务/定位索引）

- **应用启动链路**：`src/main.ts` → `src/App.vue` → `src/app/entry/AppRuntimeEntry.vue`
- **启动加载与进入战斗**：`src/app/bootstrap/useAppBootstrap.ts`、`src/app/entry/useBattleEntryGate.ts`
- **战斗 UI 主入口**：`src/app/battle/BattleView.vue`
- **战斗 UI 组件/交互**：`src/app/battle/components/*`、`src/app/battle/composables/*`
- **设置目录与持久化**：`src/app/battle/configs/*`、`src/store/settingsStore.ts`、`src/store/settingsPersistence.ts`
- **战斗引擎核心**：`src/engine/battleEngine.ts`、`src/engine/runtime/*`、`src/engine/systems/*`、`src/engine/events/*`
- **敌方 AI**：`src/engine/ai/*`
- **内置数据与模板**：`src/data/*`
- **自定义数据注入**：`src/customData/*`
- **Mod 系统**：`src/mods/runtime/*` + `src/mods/builtInMods/*` + `src/mods/examples/*`
- **国际化**：`src/locales/*`
- **资源入口**：`src/assets/*` + `src/data/assets/*`

## 2. 目录结构（与仓库一致）

```txt
.
├─ .limcode/
│  └─ plans/                                   # AI/协作计划文档（迭代方案）
├─ .vscode/                                    # 工作区配置
├─ developer_docs/                             # 开发文档
│  ├─ 00-index.md
│  ├─ 01-overview-and-quickstart.md
│  ├─ 02-codebase-map.md
│  ├─ 03-domain-model.md
│  ├─ 04-engine-loop.md
│  ├─ 05-event-pipeline.md
│  ├─ 06-store-boundary.md
│  ├─ 07-dev-guidelines.md
│  ├─ 08-playbooks.md
│  ├─ 09-ui-customization.md
│  ├─ 10-roadmap.md
│  ├─ 11-settings-catalog.md
│  ├─ 12-mod-system.md
│  └─ put_developer_docs_here.txt
├─ modder_docs/
│  ├─ mod-system-v1.md
│  └─ put_modder_docs_here.txt
├─ public/
│  └─ favicon.ico
├─ src/
│  ├─ App.vue                                  # 应用根组件（薄壳，仅挂载 AppRuntimeEntry）
│  ├─ main.ts                                  # Vue + Pinia 启动入口，注入主题样式
│  ├─ app/
│  │  ├─ entry/
│  │  │  ├─ AppRuntimeEntry.vue                # 启动流程入口（加载页 + 进入战斗门控 + BattleView 挂载）
│  │  │  ├─ battleViewAsyncComponent.ts        # BattleView 异步组件定义 + 预热加载函数
│  │  │  ├─ useAppLocaleSync.ts                # 启动期 locale 同步（settings -> i18n）
│  │  │  ├─ useBattleEntryGate.ts              # 启动完成后进入门控（支持“进入战斗”按钮）
│  │  │  └─ components/
│  │  │     └─ EntryLoadingScreen.vue          # 启动期加载屏包装组件
│  │  ├─ bootstrap/
│  │  │  ├─ resourceCatalog.ts                 # 启动资源分组清单（本地图像/远程图像/音效/预留）
│  │  │  ├─ resourcePreloader.ts               # 资源预加载执行器（按资源级超时统计）
│  │  │  ├─ types.ts                           # 启动任务模型（任务状态/指标/结果）
│  │  │  ├─ useAppBootstrap.ts                 # 应用启动编排（串行任务 + 总耗时 + ready）
│  │  │  └─ components/
│  │  │     └─ AppLoadingScreen.vue            # 分类加载页（任务卡片 + 进入战斗按钮）
│  │  └─ battle/
│  │     ├─ BattleView.vue                     # 战斗页面编排壳（store/composable 注入 + 子组件连线）
│  │     ├─ useI18n.ts                         # 轻量 i18n 访问层（locale 管理 + t()）
│  │     ├─ configs/
│  │     │  ├─ battleUi.config.ts              # UI 固定配置（控制台按钮、日志条数、慢动作倍率等）
│  │     │  ├─ battleSettings.catalog.ts       # 设置目录聚合入口（meta + 分片 settings）
│  │     │  ├─ battleSettingsCatalog.ts        # 设置目录解析/校验/归一化/依赖可见性工具
│  │     │  ├─ catalogParts/
│  │     │  │  ├─ battleSettings.catalog.debug.json
│  │     │  │  ├─ battleSettings.catalog.gameplay.json
│  │     │  │  ├─ battleSettings.catalog.hotkey.json
│  │     │  │  ├─ battleSettings.catalog.info.json
│  │     │  │  ├─ battleSettings.catalog.meta.json
│  │     │  │  └─ battleSettings.catalog.ui.json
│  │     │  └─ settingsCatalog/
│  │     │     ├─ constants.ts
│  │     │     ├─ guards.ts
│  │     │     ├─ index.ts
│  │     │     ├─ normalize.ts
│  │     │     ├─ parser.ts
│  │     │     ├─ visibility.ts
│  │     │     └─ warnings.ts
│  │     ├─ composables/
│  │     │  ├─ arenaStage/
│  │     │  │  ├─ useArenaAssetFallbacks.ts
│  │     │  │  ├─ useArenaGaugeModels.ts
│  │     │  │  ├─ useArenaInterruptFx.ts
│  │     │  │  ├─ useArenaLayoutMetrics.ts
│  │     │  │  ├─ useArenaResourceTooltip.ts
│  │     │  │  ├─ useArenaStatusModels.ts
│  │     │  │  └─ useArenaStatusTooltip.ts
│  │     │  ├─ commandPanel/
│  │     │  │  ├─ useCommandExecution.ts
│  │     │  │  ├─ useCommandPanelAvailability.ts
│  │     │  │  ├─ useCommandPanelSkillFx.ts
│  │     │  │  └─ useCommandPanelTargeting.ts
│  │     │  ├─ roleInfo/
│  │     │  │  ├─ useRoleInfoSkillAvailability.ts
│  │     │  │  └─ useRoleInfoSkillTooltip.ts
│  │     │  ├─ settings/
│  │     │  │  ├─ hotkeySettingsController.ts
│  │     │  │  ├─ settingUiEffects.ts
│  │     │  │  ├─ settingValueParser.ts
│  │     │  │  ├─ settingViewModel.ts
│  │     │  │  └─ types.ts
│  │     │  ├─ view/
│  │     │  │  ├─ useBattleCommandPanelState.ts
│  │     │  │  └─ useBattleViewLayoutMetrics.ts
│  │     │  ├─ skillAvailability.ts
│  │     │  ├─ skillFoldering.ts               # 技能按文件夹分组
│  │     │  ├─ useBattleAutoSlowMotion.ts
│  │     │  ├─ useBattleAutoStart.ts           # 自动开战（首次 idle 按设置延迟触发）
│  │     │  ├─ useBattleCommandPanelVisibility.ts
│  │     │  ├─ useBattleControls.ts
│  │     │  ├─ useBattleDebugConsole.ts
│  │     │  ├─ useBattleEngineLifecycle.ts     # 引擎生命周期（外部注入 getSettingValue / resetUiState）
│  │     │  ├─ useBattleHotkeys.ts
│  │     │  ├─ useBattleLogVisibility.ts
│  │     │  ├─ useBattleOverlay.ts
│  │     │  ├─ useBattleParticipants.ts
│  │     │  ├─ useBattleRuntimeSettingsSync.ts # 运行时设置副作用同步
│  │     │  ├─ useBattleSettings.ts            # 设置编排壳（组合 settings/* 子模块）
│  │     │  ├─ useBattleSideDrawers.ts
│  │     │  └─ useBattleSoundEffects.ts        # 战斗音效接线
│  │     ├─ components/
│  │     │  ├─ arenaStage/
│  │     │  │  ├─ ArenaAvatarCorners.vue
│  │     │  │  ├─ ArenaPortraitLayer.vue
│  │     │  │  ├─ ArenaResourceBars.vue
│  │     │  │  ├─ ArenaResourceTooltipPortal.vue
│  │     │  │  ├─ ArenaSideGauges.vue
│  │     │  │  ├─ ArenaStatusRow.vue
│  │     │  │  └─ ArenaStatusTooltipPortal.vue
│  │     │  ├─ view/
│  │     │  │  ├─ BattleViewCenterColumn.vue
│  │     │  │  ├─ BattleViewClassicColumns.vue
│  │     │  │  ├─ BattleViewImmersiveDrawers.vue
│  │     │  │  └─ BattleViewOverlayHost.vue
│  │     │  ├─ BattleArenaStage.vue            # 战场展示
│  │     │  ├─ BattleControlConsole.vue
│  │     │  ├─ BattleDebugStatModifierContent.vue
│  │     │  ├─ BattleDebugStatusApplierContent.vue
│  │     │  ├─ BattleDebugStatusEditorContent.vue
│  │     │  ├─ BattleDualRingGauge.vue
│  │     │  ├─ BattleFieldIconSlot.vue
│  │     │  ├─ BattleLog.vue
│  │     │  ├─ BattleLogsContent.vue
│  │     │  ├─ BattleRoleInfoContent.vue
│  │     │  ├─ BattleSettingsContent.vue
│  │     │  ├─ BattleSkillIcon.vue
│  │     │  ├─ BattleTargetRangeControl.vue
│  │     │  ├─ BattleTopInfo.vue
│  │     │  ├─ CharacterPanel.vue
│  │     │  ├─ CommandPanel.vue                # 目标距离滑条 + 左侧文件夹 + 右侧技能
│  │     │  └─ DistanceBar.vue
│  │     ├─ hotkeys/
│  │     │  └─ hotkeyBinding.ts
│  │     ├─ soundEffects/
│  │     │  └─ soundEffectPlayer.ts
│  │     └─ styles/
│  │        ├─ battleView.drawers.css
│  │        ├─ battleView.layout.css
│  │        └─ battleView.overlay.css
│  ├─ assets/                                   # 静态资源目录（图片/音效，文件略）
│  │  ├─ arenaBackgroundImage/
│  │  ├─ avatars/
│  │  ├─ field-effects/
│  │  ├─ portraits/
│  │  ├─ skills/
│  │  ├─ sound-effects/
│  │  └─ status-effects/
│  ├─ components/
│  │  └─ ui/
│  │     ├─ UiButton.vue
│  │     ├─ UiHotkeyInput.vue
│  │     ├─ UiHotkeyListEditor.vue
│  │     ├─ UiProgress.vue
│  │     ├─ UiSelect.vue
│  │     └─ UiSlider.vue
│  ├─ customData/
│  │  ├─ allies.ts
│  │  ├─ assetManifest.ts
│  │  ├─ assets.ts
│  │  ├─ enemies.ts
│  │  ├─ put_custom_data_here.txt
│  │  ├─ skills.ts
│  │  ├─ statusEffects.ts
│  │  └─ types.ts
│  ├─ data/
│  │  ├─ assets/
│  │  │  ├─ arenaBackgroundAssets.ts
│  │  │  ├─ assetUrl.ts
│  │  │  ├─ avatarAssets.ts
│  │  │  ├─ fieldEffectIconAssets.ts
│  │  │  ├─ portraitAssets.ts
│  │  │  ├─ skillIconAssets.ts
│  │  │  ├─ soundEffectAssets.ts
│  │  │  └─ statusEffectIconAssets.ts
│  │  ├─ presets/
│  │  │  ├─ builtinCharacterTemplates.ts
│  │  │  └─ characters.ts
│  │  ├─ registry/
│  │  │  ├─ characterRegistry.ts
│  │  │  ├─ index.ts
│  │  │  ├─ skillRegistry.ts
│  │  │  ├─ statusRegistry.ts
│  │  │  ├─ types.ts
│  │  │  └─ validators.ts
│  │  ├─ skills/
│  │  │  ├─ commonSkills.ts
│  │  │  └─ skillValidation.ts
│  │  └─ statusEffects/
│  │     └─ commonStatusEffects.ts
│  ├─ domain/
│  │  ├─ battle/
│  │  │  ├─ constants.ts
│  │  │  ├─ enums.ts
│  │  │  ├─ logTopics.ts
│  │  │  ├─ tagMatch.ts
│  │  │  ├─ tickTiming.ts
│  │  │  ├─ types.ts
│  │  │  └─ types/
│  │  │     ├─ ai.ts
│  │  │     ├─ base.ts
│  │  │     ├─ character.ts
│  │  │     ├─ event.ts
│  │  │     ├─ index.ts
│  │  │     ├─ runtime.ts
│  │  │     ├─ skill.ts
│  │  │     └─ status.ts
│  │  └─ settings/
│  │     └─ types.ts
│  ├─ engine/
│  │  ├─ battleEngine.ts
│  │  ├─ eventQueue.ts
│  │  ├─ logMeta.ts
│  │  ├─ tickScheduler.ts
│  │  ├─ ai/
│  │  │  ├─ availability.ts
│  │  │  ├─ commandIssuer.ts
│  │  │  ├─ complexDistancePlanner.ts
│  │  │  ├─ complexPriorityEngine.ts
│  │  │  ├─ conditionEvaluator.ts
│  │  │  ├─ config.ts
│  │  │  ├─ distanceMetric.ts
│  │  │  ├─ distanceModeResolver.ts
│  │  │  ├─ enemyAutoCommand.ts
│  │  │  ├─ policy.ts
│  │  │  ├─ random.ts
│  │  │  ├─ simpleCastPlanner.ts
│  │  │  ├─ simpleDistancePlanner.ts
│  │  │  ├─ targetRangeApplier.ts
│  │  │  ├─ targetResolver.ts
│  │  │  └─ types.ts
│  │  ├─ events/
│  │  │  ├─ eventDispatcher.ts
│  │  │  ├─ processEventQueue.ts
│  │  │  ├─ types.ts
│  │  │  ├─ castSession/
│  │  │  │  └─ effectBridge.ts
│  │  │  ├─ handlers/
│  │  │  │  ├─ damageApplyHandler.ts
│  │  │  │  ├─ defeatHandler.ts
│  │  │  │  ├─ healApplyHandler.ts
│  │  │  │  ├─ interruptHandler.ts
│  │  │  │  ├─ skillCastStartHandler.ts
│  │  │  │  ├─ skillEffectApplyHandler.ts
│  │  │  │  └─ skillEffect/
│  │  │  │     ├─ applyEvent.ts
│  │  │  │     ├─ shared.ts
│  │  │  │     ├─ stepEvent.ts
│  │  │  │     └─ stepGuards.ts
│  │  │  └─ skillEffects/
│  │  │     ├─ castFinalize.ts
│  │  │     ├─ interruptUtils.ts
│  │  │     ├─ payloadResolver.ts
│  │  │     ├─ resultFactory.ts
│  │  │     ├─ statusExecutors.ts
│  │  │     └─ executors/
│  │  │        ├─ dispatch.ts
│  │  │        ├─ gaugeExecutors.ts
│  │  │        ├─ moveExecutors.ts
│  │  │        ├─ queueDamageEffect.ts
│  │  │        ├─ queueHealEffect.ts
│  │  │        ├─ queueInterruptEffect.ts
│  │  │        ├─ shared.ts
│  │  │        ├─ skillMutationExecutors.ts
│  │  │        ├─ statusExecutors.ts
│  │  │        └─ types.ts
│  │  ├─ hooks/
│  │  │  ├─ hookBus.ts
│  │  │  └─ pipeline.ts
│  │  ├─ runtime/
│  │  │  ├─ battleStepRunner.ts
│  │  │  ├─ castSessionContextAdapter.ts
│  │  │  ├─ castSessionRuntime.ts
│  │  │  ├─ debugStatModifierRuntime.ts
│  │  │  ├─ debugStatusEditorRuntime.ts
│  │  │  ├─ debugStatusRuntime.ts
│  │  │  ├─ enemyAiRuntime.ts
│  │  │  ├─ engineCommandApi.ts
│  │  │  ├─ engineLifecycleController.ts
│  │  │  ├─ engineRuntimeAssembler.ts
│  │  │  ├─ engineStateRuntime.ts
│  │  │  ├─ entryAutoCastStartup.ts
│  │  │  ├─ eventQueueRuntime.ts
│  │  │  ├─ expiredStatusRuntime.ts
│  │  │  └─ runtimeFactory.ts
│  │  └─ systems/
│  │     ├─ battleResultSystem.ts
│  │     ├─ commandBuffer.ts
│  │     ├─ commandSystem.ts
│  │     ├─ cooldownSystem.ts
│  │     ├─ entryAutoCastSystem.ts
│  │     ├─ fieldSystem.ts
│  │     ├─ gaugeSystem.ts
│  │     ├─ movementSystem.ts
│  │     ├─ positionSystem.ts
│  │     ├─ skillSystem.ts
│  │     ├─ statusSystem.ts
│  │     ├─ targetRangeUtils.ts
│  │     ├─ command/
│  │     │  ├─ costAndCooldown.ts
│  │     │  ├─ lookup.ts
│  │     │  ├─ preview.ts
│  │     │  ├─ rules.ts
│  │     │  ├─ runner.ts
│  │     │  ├─ targeting.ts
│  │     │  └─ types.ts
│  │     ├─ escape/
│  │     │  └─ escapeDistanceGuard.ts
│  │     ├─ formula/
│  │     │  ├─ evaluator.ts
│  │     │  ├─ index.ts
│  │     │  ├─ parser.ts
│  │     │  └─ tokenizer.ts
│  │     └─ status/
│  │        ├─ statusControl.ts
│  │        ├─ statusEventModifiers.ts
│  │        ├─ statusImmunity.ts
│  │        ├─ statusPeriodic.ts
│  │        ├─ statusSanitizer.ts
│  │        ├─ statusShared.ts
│  │        ├─ statusStacking.ts
│  │        ├─ statusStatModifiers.ts
│  │        ├─ statusTriggers.ts
│  │        └─ statusTypes.ts
│  ├─ locales/
│  │  ├─ _shared/
│  │  │  ├─ composeLocale.ts
│  │  │  └─ types.ts
│  │  ├─ en-US/
│  │  │  ├─ battle.ts
│  │  │  ├─ core.ts
│  │  │  ├─ debug.ts
│  │  │  └─ settings.ts
│  │  ├─ zh-CN/
│  │  │  ├─ battle.ts
│  │  │  ├─ core.ts
│  │  │  ├─ debug.ts
│  │  │  └─ settings.ts
│  │  ├─ en-US.ts
│  │  └─ zh-CN.ts
│  ├─ mods/
│  │  ├─ runtime/
│  │  │  ├─ defaultMods.ts
│  │  │  ├─ logger.ts
│  │  │  ├─ types.ts
│  │  │  ├─ integration/
│  │  │  │  ├─ applyModToEngine.ts
│  │  │  │  ├─ createModCommandRuleEvaluator.ts
│  │  │  │  ├─ createModRuntime.ts
│  │  │  │  ├─ createModTickSystemRunner.ts
│  │  │  │  └─ createModAttackOutcomeEvaluator.ts
│  │  │  ├─ loader/
│  │  │  │  ├─ buildModLoadPlan.ts
│  │  │  │  ├─ discoverMods.ts
│  │  │  │  ├─ sortMods.ts
│  │  │  │  └─ validateManifest.ts
│  │  │  └─ registry/
│  │  │     ├─ commandRuleRegistry.ts
│  │  │     ├─ customEffectExecutorRegistry.ts
│  │  │     ├─ tickSystemRegistry.ts
│  │  │     └─ attackOutcomeRuleRegistry.ts
│  │  ├─ builtInMods/
│  │  │  ├─ dodgeAndCrit/
│  │  │  │  ├─ index.ts
│  │  │  │  └─ settings.ts
│  │  │  └─ fieldEffect/
│  │  │     ├─ index.ts
│  │  │     ├─ settings.ts
│  │  │     ├─ data/
│  │  │     │  ├─ fieldEffects.ts
│  │  │     │  └─ skills.ts
│  │  │     └─ executors/
│  │  │        └─ applyFieldState.ts
│  │  ├─ examples/
│  │  │  ├─ demo-command-rule/
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ manifest.ts
│  │  │  │  └─ rules/
│  │  │  │     └─ blockCastWhenTagged.ts
│  │  │  ├─ demo-custom-effect/
│  │  │  │  ├─ index.ts
│  │  │  │  ├─ manifest.ts
│  │  │  │  ├─ data/
│  │  │  │  │  └─ skills.ts
│  │  │  │  └─ executors/
│  │  │  │     └─ boostActionGauge.ts
│  │  │  ├─ demo-empty-lifecycle/
│  │  │  │  └─ index.ts
│  │  │  └─ demo-tick-system/
│  │  │     ├─ index.ts
│  │  │     ├─ manifest.ts
│  │  │     └─ systems/
│  │  │        └─ heartbeatWithSameTickEvent.ts
│  ├─ store/
│  │  ├─ battleStore.ts
│  │  ├─ battleUiStore.ts
│  │  ├─ runtimeBridge.ts
│  │  ├─ settingsPersistence.ts
│  │  ├─ settingsStore.ts
│  │  └─ battleStore/
│  │     ├─ debugPayload.ts
│  │     ├─ guards.ts
│  │     ├─ types.ts
│  │     └─ actions/
│  │        ├─ battleControlActions.ts
│  │        ├─ debugActions.ts
│  │        └─ engineBindingActions.ts
│  └─ styles/
│     ├─ tailwind.css
│     └─ themes/
│        ├─ dark.css
│        └─ default.css
├─ .gitignore
├─ env.d.ts
├─ index.html
├─ package.json
├─ postcss.config.js
├─ README.md
├─ tailwind.config.js
├─ tsconfig.json
└─ vite.config.js
```
