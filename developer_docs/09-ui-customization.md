# 09. UI 可定制化指南

---

## 9.0 文档目标与适用范围

本项目 UI 目标是：**可换样式、可换文案、可换控件布局**，并尽量避免触碰核心战斗逻辑。

适用范围：
- `src/app/battle/**`（战斗 UI）
- `src/app/entry/**`（启动入口与加载页）
- `src/styles/**`（主题与样式 token）
- `src/locales/**`（文案）
- `src/app/battle/configs/**`（UI 配置、设置目录）

---

## 9.1 快速导航（改什么，看哪里）

| 需求 | 主要修改点 | 关键文件 |
|---|---|---|
| 改按钮/提示文案 | i18n 文案资源 + `t()` 调用 | `src/locales/zh-CN.ts`、`src/locales/en-US.ts`、`src/locales/zh-CN/*`、`src/locales/en-US/*` |
| 切换主题 | 根节点 `data-atb-theme` + 主题 CSS 变量 | `src/app/battle/composables/settings/settingUiEffects.ts`、`src/styles/themes/default.css`、`src/styles/themes/dark.css` |
| 新增 UI 设置项（下拉/开关/数值） | 设置目录 JSON | `src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json` |
| 调整控制区按钮/指令分组/抽屉参数 | Battle UI 配置 | `src/app/battle/configs/battleUi.config.ts` |
| 调整技能分组算法 | 分组实现 | `src/app/battle/composables/skillFoldering.ts` |
| 调整槽位样式（条状/双圆环） | 战场渲染与双圆环组件 | `src/app/battle/components/BattleArenaStage.vue`、`src/app/battle/components/BattleDualRingGauge.vue`、`src/app/battle/components/arenaStage/ArenaPortraitLayer.vue` |
| 调整沉浸/经典布局 | 布局组件 + 抽屉逻辑 | `src/app/battle/BattleView.vue`、`src/app/battle/components/view/*`、`src/app/battle/composables/useBattleSideDrawers.ts` |
| 调整指令面板宽度策略 | 宽度计算 | `src/app/battle/composables/view/useBattleViewLayoutMetrics.ts` |
| 加载完成后手动进入战斗 | 入口门闸逻辑（非 App.vue） | `src/app/entry/AppRuntimeEntry.vue`、`src/app/entry/useBattleEntryGate.ts` |
| 新增战场背景图 | 资源映射 + 设置选项 | `src/data/assets/arenaBackgroundAssets.ts`、`src/customData/assetManifest.ts`、`battleSettings.catalog.ui.json` |

---

## 9.2 不变量

1. **逻辑与表现分离（Headless 优先）**
   - 战斗规则在 `engine/*` 与 `store/*`。
   - UI 组件只读状态、发动作，不直接改 runtime 内部字段。

2. **UI 状态写入必须通过 Store API**
   - 禁止 UI 直接写 `runtimeSnapshot` 深层字段。
   - 例如目标距离应走 `battleStore.setParticipantTargetRange(...)`。

3. **配置优先，避免模板硬编码**
   - 控制区行为、技能分组、抽屉参数等优先放入配置文件。

4. **文案统一走 i18n**
   - 业务组件应优先 `t('...')`，避免硬编码文本。
   - 例外项需在文档中标注并尽快治理。

5. **主题值优先走 token**
   - 颜色/阴影/渐变优先使用 `--atb-*` 变量。

6. **禁止项**
   - 禁止在 `engine/*` 写 UI 文案或样式逻辑。
   - 禁止在业务组件长期硬编码技能按钮/分组规则。

---

## 9.3 当前已落地能力（与代码一致）

### 9.3.1 文案与国际化

- 运行时翻译入口：`src/app/battle/useI18n.ts`
- 文案资源入口：`src/locales/zh-CN.ts`、`src/locales/en-US.ts`
- 设置联动：
  - `ui.locale` 变更后，`useSettingUiEffects` 调用 `setI18nLocale(...)`
  - 文件：`src/app/battle/composables/settings/settingUiEffects.ts`

已迁移的 aria 文案（示例）：
- `battle.aria.statusDetailToggle`（状态详情展开按钮）
- `battle.aria.ringCenterAction`（双圆环中心按钮）

新增 aria 文案时，请优先落到 locale 资源，不要在组件模板硬编码。

---

### 9.3.2 主题切换（default / dark）

- 主题切换机制：`applyTheme()` 将 `ui.theme` 写到 `document.documentElement[data-atb-theme]`。
- 文件：`src/app/battle/composables/settings/settingUiEffects.ts`
- 主题样式文件：
  - `src/styles/themes/default.css`
  - `src/styles/themes/dark.css`
- 样式加载入口：`src/main.ts`（显式 import 主题 CSS）
- 设置项来源：`battleSettings.catalog.ui.json` 的 `ui.theme`

**新增主题（如 custom）必须同步修改：**
1. 新增 `src/styles/themes/custom.css`
2. 在 `src/main.ts` import 该文件
3. 扩展 `BattleThemeCode`（`src/domain/battle/types/base.ts`）
4. 扩展 `normalizeThemeCode`（`settingUiEffects.ts`）
5. 在 `battleSettings.catalog.ui.json` 增加 `ui.theme.options`

---

### 9.3.3 控制区与指令面板（配置驱动）

配置文件：`src/app/battle/configs/battleUi.config.ts`

可配置内容：
- `controls`：控制按钮顺序/可见/禁用
- `commandPanel`：技能排序、元信息显示、分组文件夹、回退分组
- `sideDrawers`：抽屉交互阈值与动画参数
- `commandPanelWidth`：面板宽度上下限
- `log.recentCount`、`slowMotion` 等 UI 相关参数

> 注意：**语言/主题等设置项本身不在 `battleUi.config.ts`**，而在设置目录 JSON：
> `src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`

---

### 9.3.4 技能分组规则（buildSkillFolderSections）

实现：`src/app/battle/composables/skillFoldering.ts`

分组顺序：
1. 先按 `skillIds` 精确归类（按 folder 顺序）
2. 再按 `tagsAny` 归类（按 folder 顺序）
3. 未命中时进入 `fallbackFolder`（若配置）

---

### 9.3.5 双圆环槽位样式（`ui.gaugeStyle`）

设置项：`ui.gaugeStyle`
- `bar`：条状
- `doubleRing`：双圆环

相关文件：
- 切换渲染：`BattleArenaStage.vue`
- 双圆环实现：`BattleDualRingGauge.vue`
- 双圆环定位：`ArenaPortraitLayer.vue`

行为细节：
- 中心按钮点击事件透传到 `BattleView`
- `BattleView.handleRingCenterClick` 仅在 **ally + phase=running** 时强制展开指令面板
- enemy 点击会被忽略

Dark Reader 说明：
- 组件已添加 `data-darkreader-ignore` 与 `darkreader-ignore`。
- 若扩展仍改写 SVG 渐变/描边导致不可见，请对该页面禁用插件。

双圆环可调 token（完整建议集）：
- `--atb-gauge-ring-move-start` / `--atb-gauge-ring-move-end`
- `--atb-gauge-ring-action-start` / `--atb-gauge-ring-action-end`
- `--atb-gauge-ring-track-inner` / `--atb-gauge-ring-track-outer`
- `--atb-gauge-ring-center-border`
- `--atb-gauge-ring-center-highlight`
- `--atb-gauge-ring-center-shadow`
- `--atb-gauge-ring-center-icon`
- `--atb-gauge-ring-center-bg`

> 注：`--atb-gauge-ring-move` / `--atb-gauge-ring-action` 目前主要用于 token 体系对齐，不是双圆环 SVG 渐变的直接输入。

---

### 9.3.6 目标距离滑条位置

- `BattleTargetRangeControl` 已内置于 `CommandPanel` 顶部（`layout='panel'`）
- 透传链路：
  - `BattleView` -> `BattleViewCenterColumn` -> `CommandPanel`
  - `update:target-range` -> `battleStore.setParticipantTargetRange(...)`

---

### 9.3.7 手动多目标回退规则

实现：
- `src/app/battle/composables/commandPanel/useCommandPanelTargeting.ts`
- `src/app/battle/composables/commandPanel/useCommandExecution.ts`

规则：
- 对“需要手动选目标”且候选 > 1 的技能：
  - 自动选 `id` 最小目标
  - 返回 `fallbackMessage`
  - `CommandPanel` 发出 `auto-target-fallback`
  - `BattleView` 追加系统日志

---

### 9.3.8 BattleView 双布局 + 覆盖抽屉（immersive / classic）

设置项：`ui.layoutMode`
- `immersive`（默认）：中间战场全宽，左右栏改为覆盖抽屉
- `classic`：传统三列

相关文件：
- 主视图：`src/app/battle/BattleView.vue`
- 布局组件：`components/view/BattleViewImmersiveDrawers.vue`、`BattleViewClassicColumns.vue`
- 抽屉逻辑：`composables/useBattleSideDrawers.ts`

抽屉参数：`battleUiConfig.sideDrawers`
- `pcOpenEdgePx`
- `pcCloseEdgePx`
- `pcCloseDelayMs`
- `animationMs`
- `mobileViewportWidthPercent` + `mobileMaxWidthPx`

---

### 9.3.9 指令面板宽度：旧布局基准 + 偏移量

设置项：`ui.commandPanelWidthOffset`（建议范围 `-360 ~ 720`）

计算实现：`useBattleViewLayoutMetrics.ts`
- 先按 classic 口径计算 base width
- 再 `base + offset`
- 最后按 `battleUiConfig.commandPanelWidth.{minPx,maxPx}` 裁剪

---

### 9.3.10 加载完成后“手动进入战斗”开关（修正）

设置项：`ui.requireEnterBattleButton`
- `false`：加载完成后自动进入
- `true`：显示“进入战斗”按钮

实际渲染入口（不是 `src/App.vue`）：
- `src/app/entry/AppRuntimeEntry.vue`
- `src/app/entry/useBattleEntryGate.ts`
- `src/app/entry/components/EntryLoadingScreen.vue`
- `src/app/bootstrap/components/AppLoadingScreen.vue`

---

### 9.3.11 战场背景图（`ui.arenaBackground`）

设置项：`ui.arenaBackground`
- `none`
- `test-1080p`（示例）

资源映射：
- 本地资源目录：`src/assets/arenaBackgroundImage/*`
- 远程 manifest：`src/customData/assetManifest.ts`（`arenaBackgroundImages`）
- 统一解析：`src/data/assets/arenaBackgroundAssets.ts` (`resolveArenaBackgroundImage`)

渲染与回退：
- 渲染在 `BattleArenaStage.vue` 底层
- `object-fit: none` + `object-position: center bottom`
- 加载失败回退透明占位，不影响交互逻辑

新增背景 ID 时同步修改：
1. 本地资源或远程 manifest
2. `battleSettings.catalog.ui.json` 的 `ui.arenaBackground.options`

---

### 9.3.12 Slot 可扩展性（当前现状）

当前已存在的可覆盖插槽：
- `BattleLog.vue`：`<slot name="item" :entry="entry">`
- `BattleViewClassicColumns.vue`：默认 `<slot />`（承接中间列）

说明：
- 技能按钮、目标选择器等区域尚未全面 slot 化。
- 若要推进“可换控件”，建议优先在 `CommandPanel`、`BattleTargetRangeControl` 增加可替换 slot。

---

## 9.4 更新执行手册

### 9.4.1 改文案（不改逻辑）

1. 修改 `src/locales/zh-CN/*` / `src/locales/en-US/*`
2. 组件只使用 `t('...')`
3. 避免新增硬编码文本
4. 验证中英文都能回退正确

### 9.4.2 新增主题（custom）

1. 新建 `src/styles/themes/custom.css`（复用 `--atb-*` token）
2. `src/main.ts` 引入该 CSS
3. 扩展 `BattleThemeCode` + `normalizeThemeCode`
4. 设置目录增加 `ui.theme` 选项
5. 验证 `data-atb-theme="custom"` 生效

### 9.4.3 新增语言（如 ja-JP）

1. 新建 locale bundle（参照 `zh-CN` / `en-US`）
2. 扩展 `BattleLocaleCode`
3. 扩展 `normalizeLocaleCode`
4. 设置目录增加 `ui.locale` 选项
5. 验证 `setI18nLocale` 可切换

### 9.4.4 调整指令面板分组

1. 修改 `battleUi.config.ts` 的 `commandPanel.folders`
2. 评估 `skillIds` 与 `tagsAny` 冲突顺序
3. 保留 `fallbackFolder` 兜底
4. 验证“空文件夹/无技能”显示正确

### 9.4.5 新增战场背景图

1. 本地放图或写 manifest
2. settings catalog 增加选项
3. 验证加载成功与失败回退
4. 确认底部对齐与裁剪符合预期

### 9.4.6 双圆环视觉改造

1. 优先改主题 token
2. 必要时改 `BattleDualRingGauge.vue`（SVG 渐变/滤镜）
3. 定位改 `ArenaPortraitLayer.vue`
4. 保持中心按钮事件链不变

---

## 9.5 已知问题与后续改进建议

1. **i18n 一致性**：关键 aria 文案已迁移；后续新增文案继续遵循“先 locale、后组件”的策略。
2. **设置目录可国际化**：`battleSettings.catalog.ui.json` 当前 `label` 多为中文静态文本，可逐步升级为 `labelKey`。
3. **Slot 覆盖面有限**：关键区域（技能按钮、目标选择器）可继续 slot 化。
4. **插件干扰**：Dark Reader 对 SVG 仍可能有不可控影响，需保留排障提示。

---

## 9.6 Tailwind 混合式样式规范

项目采用：**Tailwind utilities + `--atb-*` Design Tokens + 局部复杂 CSS**。

1. 布局/间距/排版优先 utility class。
2. 主题值必须走 token，避免业务组件硬编码颜色。
3. 动画/伪元素/复杂滤镜保留在 scoped CSS 或 `src/app/battle/styles/*.css`。
4. 可读性优先，避免超长 class 串。

preflight 已关闭（`tailwind.config.js`）。  
请保留 `src/styles/tailwind.css` 中的边框基础层（`border-style: solid`、`border-color: currentColor`）。

---

## 9.7 UI 相关 PR 检查清单

- [ ] 是否遵守“逻辑与表现分离”，无引擎层 UI 污染。
- [ ] 是否通过 store API 交互，未直接改 runtimeSnapshot 深层字段。
- [ ] 是否优先复用配置（`battleUi.config.ts` / settings catalog），避免模板硬编码。
- [ ] 是否优先复用 `--atb-*` token，而非硬编码主题值。
- [ ] 是否避免新增硬编码文案（尤其 aria 文本）。
- [ ] 新增主题/语言时，是否同步更新类型定义与 normalize 逻辑。
- [ ] `npm run build` 是否通过。
- [ ] 是否人工验证关键页面：`BattleView`、`CommandPanel`、`CharacterPanel`。