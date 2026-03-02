# 06. Store 与响应式边界

本文档定义 Battle 页面三类状态源的单向职责边界，并给出 AI 代码修改时的落点规则。

> 目标：避免「UI 直改 runtime」「settings 逻辑散落组件」「store 间互相回写」导致的耦合与不可维护。

---

## 6.1 三 Store 分责总览

| Store | 单一职责 | 允许持有的状态 | 禁止承载 |
| --- | --- | --- | --- |
| `src/store/battleStore.ts` | runtime 与 engine 编排 | 战斗运行态快照与控制态 | 页面交互态、设置真源 |
| `src/store/battleUiStore.ts` | 页面交互 UI 态 | 选择、抽屉开关、面板交互状态 | 引擎对象、设置持久化 |
| `src/store/settingsStore.ts` | 设置真源 + 持久化入口 | `settingsValues` 与可见/锁定判定 | engine/runtime 直接控制 |

**总原则：**
- runtime 改动走 `battleStore` action。
- UI 交互改动走 `battleUiStore` action。
- 设置改动走 `settingsStore.setSettingValue`。
- settings 对 runtime 的影响，通过 composable 层集中同步，不散落在组件事件里。

---

## 6.2 `battleStore`（runtime only）

位置：`src/store/battleStore.ts`

### 6.2.1 职责

`battleStore` 仅负责 battle runtime/engine 编排：

1. **引擎绑定/解绑**
   - `bindEngine(engine)`
   - `unbindEngine()`
2. **运行时快照同步**
   - `runtimeSnapshot`（`shallowRef<BattleRuntimeSnapshot | null>`）
   - `pushRuntimeSnapshot(snapshot)`（通常由 engine 订阅回调驱动）
3. **控制态**
   - `phase`
   - `winnerId`
   - `battleConclusion`
   - `battleConclusionActorId`
   - `timeScale`
   - `isPaused`
4. **战斗动作**
   - `startBattle / stopBattle / restartBattle`
   - `pauseBattle / resumeBattle / stepBattle`
   - `setTimeScale`
   - `setParticipantTargetRange`
5. **命令与调试转发**
   - `issueCommand`
   - `appendSystemLog`
   - `applyDebugStatus`
   - `queryDebugParticipantStatuses`
   - `editDebugParticipantStatus`
   - `modifyDebugParticipantStats`

### 6.2.2 派生只读数据

- `hasActiveBattle`（`phase === 'running'`）
- `participants`（来自 `runtimeSnapshot?.participants ?? []`）

### 6.2.3 实现边界（性能 + 响应式）

- 高频大对象快照使用 `shallowRef`：`runtimeSnapshot`。
- `runtimeBridge` 使用 `markRaw(createRuntimeBridge(...))`。
- 引擎实例在 bind 时 `markRaw(instance)` 并存于 `shallowRef`。
- 快照写入统一走 `runtimeBridge.push()`，其内部 clone 后替换引用：
  - 优先 `structuredClone`
  - 回退 `JSON.parse(JSON.stringify(...))`

### 6.2.4 禁止项

- 不在 `battleStore` 中持有 UI 交互状态。
- 不在 `battleStore` 中持有设置真源或 localStorage 逻辑。
- 组件/其它模块不得直接改 `runtimeSnapshot` 内部字段。

---

## 6.3 `battleUiStore`（仅交互态）

位置：`src/store/battleUiStore.ts`

### 6.3.1 职责

仅持有 Battle 页交互状态，不承载配置来源、不直接操作 engine。

当前 `uiState` 字段：

- `selectedSkillId`
- `selectedTargetId`
- `isSlowMotionEnabled`
- `leftDockPinnedOpen`
- `rightDockPinnedOpen`
- `leftDockHoverOpen`
- `rightDockHoverOpen`
- `activeCommandFolderId`

### 6.3.2 对外动作

- `setSelectedSkillId`
- `setSelectedTargetId`
- `setSlowMotionEnabled`
- `setActiveCommandFolderId`
- `setSideDockPinnedOpen`
- `setSideDockHoverOpen`
- `closeAllSideDocks`
- `resetUiState`

### 6.3.3 禁止项

- 不直接修改 `battleStore.runtimeSnapshot`。
- 不直接调用 engine 实例方法。
- 不承载 settings 持久化状态。

---

## 6.4 `settingsStore`（设置真源 + 持久化入口）

位置：
- `src/store/settingsStore.ts`
- `src/store/settingsPersistence.ts`

### 6.4.1 职责

- 维护唯一设置状态源：`settingsValues`
- 提供设置读写 API：
  - `setSettingValue(settingId, nextValue, options?)`
  - `getSettingValue(settingId)`
- 提供 UI 可见性/锁定判定：
  - `isSettingLocked`
  - `isSettingVisible`
- 重置：`resetSettingsToDefault`
- 持久化：通过 `loadSettings/saveSettings` 与 localStorage 交互

### 6.4.2 关键行为约定

- `setSettingValue` 会先 `normalizeSettingValue`；非法值返回 `false`。
- `setSettingValue` 支持 `ignoreLock`（默认 `false`）。
- 值实际变化时自动持久化，不需要调用方额外保存。
- `getSettingValue` 会做归一化读取，异常/未知返回 `undefined`。
- 持久化 payload 含 `version/schema`，版本不匹配回退默认值。

### 6.4.3 禁止项

- 不在 settings store 内直接驱动 engine 行为（例如直接 `engine.start()`）。
- 不把 UI 临时态（选中项、抽屉开关）塞进 settings。

---

## 6.5 composable 接线边界（副作用收敛层）

### 6.5.1 `useBattleEngineLifecycle`

位置：`src/app/battle/composables/useBattleEngineLifecycle.ts`

职责：
- 在 `onMounted` 创建 engine 并调用 `battleStore.bindEngine(...)`
- 创建引擎时注入：
  - `timeScale`
  - `getSettingValue`
- 可选调用 `resetUiState`
- 在 `onBeforeUnmount` 调用 `battleStore.unbindEngine()` 并重置 UI

边界：
- 通过参数注入 `getSettingValue`，不反向依赖 settings store 具体实现。

### 6.5.2 `useBattleRuntimeSettingsSync`

位置：`src/app/battle/composables/useBattleRuntimeSettingsSync.ts`

职责：
- 监听 `gameplay.defaultTimeScale`，同步到 `battleStore.setTimeScale`
- 当 `mod.bulletTime.enabled = false`（或 bulletTime mod 未启用、设置未注册）且当前慢动作开启时：
  - 强制关闭 `isSlowMotionEnabled`
  - 还原默认倍速（`gameplay.defaultTimeScale`）

### 6.5.3 其它“settings -> runtime”副作用 composable

当前项目中，设置影响 runtime 不只一处，主要还包括：

- `useBattleAutoStart`：按设置自动开战
- `useBattleAutoSlowMotion`：按设置自动进入/退出子弹时间并调整 `timeScale`

因此推荐表述：

> settings 对 runtime 的副作用，应集中在 composable 层（如 runtime sync / auto start / auto slow motion），而不是散落在组件点击事件或模板表达式中。

### 6.5.4 `BattleView.vue` 角色

`BattleView.vue` 是页面编排壳：
- 统一接线 store + composables
- 视图细分到 `components/view/*`
- 避免 store 间互相写入形成耦合

---

## 6.6 修改落点规则

### 6.6.1 决策树

1. 你要改的是“战斗运行逻辑/引擎交互”吗？
   - 是：改 `battleStore` action 或 engine/composable。
2. 你要改的是“页面交互状态（选中、开关、抽屉）”吗？
   - 是：改 `battleUiStore`。
3. 你要改的是“设置值、设置可见/锁定、持久化”吗？
   - 是：改 `settingsStore` / `settingsPersistence` / settings catalog。
4. 你要实现“某个设置变更后自动影响 runtime”吗？
   - 是：新增或扩展 composable 监听，不要在组件里到处写 watch/if。

### 6.6.2 提交前自检清单

- [ ] 是否出现了组件直接改 `runtimeSnapshot.xxx`？
- [ ] 是否绕过 `battleStore` 直接调用 engine？
- [ ] 是否把 UI 临时态写入 settings store？
- [ ] 是否把 settings 改动副作用散落在多个组件？
- [ ] action 命名是否与现有约定一致（如 `pauseBattle` 而非 `pause`）？

---

## 6.7 明确禁止项

- UI 直接改 `runtimeSnapshot` 内部字段。
- 绕过 `battleStore` 直接操作引擎内部对象。
- 在 `battleStore` 回填 settings/UI 业务状态（破坏边界）。
- settings 变化直接散落在组件中改 engine（应集中到 composable 副作用层）。


总结：**runtime、UI、settings 三者分层，各司其职；跨层影响通过编排层（composable）显式连接。**
