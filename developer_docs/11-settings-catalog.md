# 统一设置目录编辑指南

## 0. TL;DR

### 你应该改哪些文件

- 分类元信息：`src/app/battle/configs/catalogParts/battleSettings.catalog.meta.json`
- 分类设置分片：
  - `src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`
  - `src/app/battle/configs/catalogParts/battleSettings.catalog.info.json`
  - `src/app/battle/configs/catalogParts/battleSettings.catalog.gameplay.json`
  - `src/app/battle/configs/catalogParts/battleSettings.catalog.hotkey.json`
  - `src/app/battle/configs/catalogParts/battleSettings.catalog.debug.json`

### 代码入口

- **原始聚合入口**（拼接 JSON）：`src/app/battle/configs/battleSettings.catalog.ts`
- **实际读取入口**（parse/normalize/readXxx）：`src/app/battle/configs/battleSettingsCatalog.ts`

> 不要把 `battleSettings.catalog.ts` 误认为唯一“读取点”。

### 聚合顺序

固定为：`ui -> info -> gameplay -> hotkey -> debug -> enabledModSettings`

---

## 1. 架构与职责

```text
src/app/battle/configs/
├─ battleSettings.catalog.ts         # raw 聚合（按固定顺序拼 settings）
├─ battleSettingsCatalog.ts          # 解析后导出（运行时读取入口）
└─ catalogParts/
   ├─ battleSettings.catalog.meta.json
   ├─ battleSettings.catalog.ui.json
   ├─ battleSettings.catalog.info.json
   ├─ battleSettings.catalog.gameplay.json
   ├─ battleSettings.catalog.hotkey.json
   └─ battleSettings.catalog.debug.json
```

### 分类 ID 约束

当前有效分类固定为：

- `ui`
- `info`
- `gameplay`
- `hotkey`
- `debug`
- `mod`

写其它分类会在解析时被判非法并跳过。

---

## 1.1 Mod 设置项的静态拼入

Mod 设置不在运行时动态注册，而是通过 `src/mods/enabledMods.ts` 静态拼入：

- `enabledMods`：控制实际启用的 Mod
- `enabledModSettings`：把 Mod 的设置定义合并进 catalog

禁用 Mod 后对应设置项会从 catalog 消失，值不会保留。

常见内置 Mod 设置定义位置：

- `src/mods/builtInMods/<mod>/settings.ts`
- `category` 固定为 `mod`
- 例：场地效果免疫过滤开关 `mod.fieldEffectRespectStatusImmunity`

---

## 2. 设置项字段语义（按运行时行为解释）

每个设置项核心字段：

- `id`: 全局唯一，如 `ui.theme`
- `category`: 所属分类（必须是合法分类）
- `label`: UI 标签
- `type`: `boolean | number | select | hotkey | hotkeyList`
- `default`: 默认值
- `locked`: `true` 时面板可见但不可改
- `visible`: `false` 时不显示
- `dependsOn`: 显示依赖条件

数字/枚举补充字段：

- `number`: `min / max / step / options`（`options` 可选）
- `select`: `options`（必需）

快捷键补充类型：

- `hotkey`: 单个键位（字符串，`""` = 未绑定）
- `hotkeyList`: 键位列表 CSV（如 `"Escape,Tab"`）

### dependsOn 规则

示例：

```json
"dependsOn": {
  "settingId": "mod.bulletTime.enabled",
  "equals": true
}
```

说明：

1. 父项可见 + 依赖链成立 + 值匹配时，子项才显示。
2. `equals` 省略时，等价于 `equals: true`。
3. 子项隐藏时不会清空值，父项恢复后会按原值显示。

---

## 3. 解析与归一化

### 3.1 parse 阶段

- 非法设置会被跳过并输出 warning。
- `select.default` 不在 `options` 中时，回退首项。
- 非法 `dependsOn` 会被忽略。

### 3.2 normalize 阶段

- `boolean`: 非布尔值 -> 回退 default
- `number`:
  - 若定义了 `options`：必须命中候选值，否则回退 default
  - 否则按 `min/max/step` clamp + step 对齐
- `select`: 值不在 options -> 回退 default
- `hotkey`: 非法键码 -> 回退 default（再规范化）
- `hotkeyList`: 会被**去重 + 规范化 + 排序**后保存

---

## 4. 持久化行为（localStorage）

- key：`atb:battle-settings`
- schema：`{ version, values }`
- 版本来源：catalog `meta.version`

加载策略：

1. 读取/解析失败 -> 使用默认值
2. `version` 不一致 -> 使用默认值
3. 字段非法 -> **仅该字段回退默认值**（不是全量清空）

其它关键点：

- 隐藏项值不会强制清空。
- UI 每次改值会写入 localStorage。
- 你改了 `default` 但看不到效果，通常是因为本地已有持久化值覆盖。
- `loadSettings` 内置了子弹时间旧 key 自动迁移（新 key 优先）：
  - `gameplay.allowBulletTime` -> `mod.bulletTime.enabled`
  - `gameplay.allowManualToggleBulletTime` -> `mod.bulletTime.allowManualToggle`
  - `gameplay.autoBulletTimeWhenReady` -> `mod.bulletTime.autoWhenReady`
  - `gameplay.autoBulletTimeMode` -> `mod.bulletTime.autoMode`
  - `gameplay.autoBulletTimeMaxDurationTick` -> `mod.bulletTime.autoMaxDurationTick`

---

## 5. UI 渲染规则（避免“改了没变”）

设置面板控制类型由 ViewModel 决定：

- `hotkey` -> 热键输入控件
- `hotkeyList` -> 黑名单编辑器
- `select/boolean/多数 number` -> Select
- `slider` -> 仅白名单 number

### Slider 白名单（当前）

当前只有这两个 number 走 Slider：

- `ui.commandPanelWidthOffset`
- `gameplay.autoStartBattleDelaySec`

> 仅写 `min/max/step` 不会自动变 Slider；新增 slider 需改白名单逻辑。

---

## 6. 编辑 SOP

### Step A：定位

1. 找到目标设置项所在分片。
2. 确认是否有依赖（`dependsOn`）。
3. 若是 `select`/`number(options)`，先检查 `default` 是否在候选中。

### Step B：修改

1. 仅改对应 JSON 分片（必要时改 `meta.version`）。
2. 保持 `id/category/type` 与现有消费逻辑一致。

### Step C：自检

1. JSON 语法正确。
2. `id` 唯一、`category` 合法。
3. `dependsOn.settingId` 存在。
4. `default` 类型和值合法。

### Step D：验证

1. 刷新页面。
2. 在设置面板确认显示/禁用/依赖行为。
3. 检查 localStorage：`atb:battle-settings`。
4. 若验证默认值，先“重置设置”或提升 `meta.version`。

---

## 7. 常见改法

### 7.1 主题锁为暗色

改 `ui.theme`：

```json
"default": "dark",
"locked": true
```

---

### 7.2 隐藏“单步”

改 `gameplay.allowStep`：

```json
"default": false,
"visible": false
```

---

### 7.3 自动子弹时间（超时退出）

推荐组合：

- `mod.bulletTime.enabled` -> `true`
- `mod.bulletTime.autoWhenReady` -> `true`
- `mod.bulletTime.autoMode` -> `"untilCastOrTimeout"`
- `mod.bulletTime.autoMaxDurationTick` -> 例如 `20`

---

### 7.4 关闭受击打断

改 `gameplay.interruptMode`：

```json
"default": "none"
```

可选值：

- `none`
- `anyDamage`
- `poise`（预留；当前会记录日志并按 none 行为处理）

---

### 7.5 槽位样式（条状 / 双圆环）

改 `ui.gaugeStyle`：

```json
"default": "doubleRing"
```

可选值：`bar` / `doubleRing`

---

### 7.6 指令面板显示策略

改 `ui.commandPanelVisibility`：

```json
"default": "ready"
```

可选值：

- `always`
- `ready`

补充：双圆环中心按钮（我方）可在战斗中强制展开面板；发出指令后会收起到策略态。

---

### 7.7 敌方 complex AI 优先级重算间隔

改 `gameplay.enemyAiPriorityRecalcIntervalTick`：

```json
"default": 3
```

建议：

- `1`: 每 Tick 重算（灵活，开销高）
- `3`: 平衡默认
- `5+`: 更依赖缓存（开销低）

该设置优先级高于角色侧 `recalcIntervalTick`；设置非法时回退角色配置与默认值。

---

### 7.8 布局模式（沉浸 / 经典）

改 `ui.layoutMode`：

```json
"default": "immersive"
```

可选值：

- `immersive`
- `classic`

---

### 7.9 指令面板宽度偏移（Slider）

改 `ui.commandPanelWidthOffset`：

```json
"default": 0,
"min": -360,
"max": 720,
"step": 8
```

说明：

- 在 classic 基准宽度上加减（px）
- 最终仍受 `battleUi.config.ts` 的 `commandPanelWidth.minPx/maxPx` 保护

---

### 7.10 加载完成后是否需点击“进入战斗”

改 `ui.requireEnterBattleButton`：

```json
"default": false
```

联动：

- `false`: 加载完成后可直接进入 BattleView
- `true`: 需手动点“进入战斗”
- 若同时开启 `gameplay.autoStartBattle=true`，自动开始延迟从“进入战斗后”开始计时

---

### 7.11 自动开始战斗（支持小数秒）

当前真实默认值：

- `gameplay.autoStartBattle`: `false`
- `gameplay.autoStartBattleDelaySec`: `0`

可改为：

```json
"id": "gameplay.autoStartBattle",
"default": true
```

```json
"id": "gameplay.autoStartBattleDelaySec",
"default": 0.8,
"min": 0,
"max": 30,
"step": 0.1
```

说明：自动开始只在首次可触发窗口消费一次。

---

### 7.12 战场背景图（本地 + 远程）

设置项：`ui.arenaBackground`（`select`）

资源来源：

1. 本地：`src/assets/arenaBackgroundImage/`（文件名去扩展名作为 ID）
2. 远程：`src/customData/assetManifest.ts` -> `assetManifest.arenaBackgroundImages`

行为：

- 渲染在战场底层
- 不缩放（`object-fit: none`）
- `center bottom`
- 超出裁剪
- 加载失败回退透明占位图

注意：设置面板 options 是静态配置，**不会自动扫目录生成下拉项**。

---

### 7.13 BattleView 快捷键与黑名单

主要项：

- `hotkey.togglePause`
- `hotkey.castSelectedSkill`
- `hotkey.folder.attack`
- `hotkey.folder.buff`
- `hotkey.folder.debuff`
- `hotkey.folder.escape`
- `hotkey.blacklist`

当前默认：上述 hotkey 默认多为 `""`（未绑定），黑名单默认 `"Escape,Tab"`。

规则：

- 仅 BattleView 生效
- overlay 打开时不触发
- 聚焦输入控件时不触发
- 同键冲突：后绑定覆盖，旧项清空
- 黑名单键无法绑定，运行时也会忽略
- `hotkeyList` 会去重排序，保存后顺序可能变化

---

### 7.14 技能图标显示开关

设置项：`ui.showSkillIcons`（boolean）

- `true`: 显示图标
- `false`: 文本布局

覆盖范围：

1. `CommandPanel`
2. `BattleRoleInfoContent`（敌方技能列表）

读取边界在 `BattleView`，子组件通过 props 接收。

---

### 7.15 何时提升 `meta.version`

建议在以下场景提升 `battleSettings.catalog.meta.json` 的 `version`：

- 想强制所有用户回到新默认值
- 设置语义发生不兼容变化
- 旧持久化值继续保留会造成错误行为

---

## 8. 常见错误与排查

1. JSON 语法错误（逗号/引号/括号）
2. `default` 不在 `options` 中
3. 类型不匹配（如 boolean 写成字符串）
4. `dependsOn.settingId` 写错或依赖循环
5. 误以为 number 自动渲染 slider
6. 改了 default 但被本地持久化覆盖
7. 改错文件（应改 catalogParts，却改了运行时逻辑文件）

---

## 9. 生效方式

1. 保存分片 JSON（必要时保存 meta）
2. 刷新页面
3. 若要验证默认值行为：
   - 重置设置，或
   - 清理 localStorage 的 `atb:battle-settings`，或
   - 提升 `meta.version`

---

## 10. 面向 Agent 的执行约束（建议）

- 优先最小改动（只改目标项）
- 不在无需求时改 `id/type/category`
- 改 `select` 时同时维护 `options` 与 `default`
- 改依赖时验证父项存在且可达
- 提交前保证 JSON 可解析

> 这份文档的目标是让 Agent 在“改配置而不是改逻辑”场景下，稳定、可预测地完成任务。