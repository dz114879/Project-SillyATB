# 12. Mod 系统（开发者向）

> 本文面向项目维护者/引擎开发者，重点解释 **Mod 系统在引擎中的实现结构、生命周期、扩展链路与排障方法**。  
> 如果你是 Mod 作者，请优先阅读：`modder_docs/mod-system-v1.md`。

---

## 12.1 这份文档解决什么问题

在 ATB 引擎里，Mod 系统承担的是“**行为扩展 + 可选数据注入层**”。

你可以把它理解成：

- `customData/*`：用户长期维护的数据入口
- `mods/*`：按启用白名单注入数据并扩展运行时行为

本文回答四类问题：

1. Mod 是怎么被发现、校验、排序并接入引擎的？
2. setup / teardown 的生命周期如何保证幂等与失败隔离？
3. 三类扩展能力（custom effect / command rule / tick system）如何进入主链路？
4. 出问题时日志在哪里看、如何快速定位？

---

## 12.2 v1 目标与非目标（边界）

### v1 已覆盖目标

1. 自动发现：支持 `src/mods/**/index.ts`
2. 加载约束：支持稳定排序与依赖约束（`order + dependsOn`）
3. 生命周期：支持 setup / teardown，且可重复 start/stop
4. 扩展能力：支持注册 custom effect executor / command rule / tick system / attack outcome rule
5. 主链路接入：
   - command rule 接入统一 command 校验链
   - tick system 每 tick 执行，支持 sameTick 入队事件
6. 稳定性：失败隔离（mod/setup/executor/rule/system 失败不拖垮主循环）

### v1 明确不做

- 远程下载 / 热更新
- 沙箱隔离
- 重做 data registry（仍以 builtin + customData 为主，仅新增 mod data 的 append 扩展）

---

## 12.3 代码结构地图（先建立整体坐标）

核心目录：`src/mods/runtime/`

- `types.ts`
  - `AtbMod`、`ModManifest`、`ModSetupContext`、`ModLoadPlan` 等核心类型
- `logger.ts`
  - mod loader/runtime 的日志封装（控制台 + `[mods]` 系统日志）
- `loader/`
  - `discoverMods.ts`：通过 `import.meta.glob('/src/mods/**/index.ts')` 发现入口
  - `validateManifest.ts`：校验 manifest、归一化字段、检查重复 id
  - `sortMods.ts`：`order asc -> id asc` + `dependsOn` 拓扑排序
  - `buildModLoadPlan.ts`：汇总 discovered/validated/sorted + warnings/errors
- `registry/`
  - `customEffectExecutorRegistry.ts`
  - `commandRuleRegistry.ts`
  - `tickSystemRegistry.ts`
  - `attackOutcomeRuleRegistry.ts`
  - 四者都支持 register/get/list/clear，且默认 `override=true`
- `integration/`
  - `createModRuntime.ts`：setup/teardown 编排，自动记录 unregister
  - `applyModToEngine.ts`：接入 engine 生命周期
  - `createModCommandRuleEvaluator.ts`：把 command rule registry 串到命令校验
  - `createModTickSystemRunner.ts`：把 tick system registry 串到每 tick 执行
  - `createModAttackOutcomeEvaluator.ts`：把 attack outcome registry 串到 DamageApply 判定
- `data/`
  - `collectModDataExtensions.ts`：收集 mod data（skills/statusEffects/fieldEffects 的 append 扩展）
- `defaultMods.ts`
  - 默认 discovery + build load plan，并输出加载日志

---

## 12.4 从发现到运行：完整加载流程

以 `createBattleEngine()` 为入口，流程如下：

1. **拿到 Mod 输入**
   - 默认：`defaultModLoadPlan`
   - 可注入：`CreateBattleEngineOptions.mods`
   - **本项目入口**：`src/app/battle/composables/useBattleEngineLifecycle.ts`
     - 通过 `src/mods/enabledMods.ts` 的 `enabledMods` 显式传入 `createBattleEngine({ mods })`
     - 这是实际启用白名单：未加入 `enabledMods` 的 mod 即使被 discover 也不会被加载
     - 同文件的 `enabledModSettings` 会在 `battleSettings.catalog.ts` 合并进设置目录

2. **构建 Load Plan**（`buildModLoadPlan`）
   - 产出：
     - `discoveredMods`
     - `validatedMods`
     - `sortedMods`（最终可加载）
     - `warnings/errors`

3. **收集并注入 mod data（append-only）**
   - 读取 `mod.data.skills/statusEffects/fieldEffects`
   - 严格按 `sortedMods` 顺序追加
   - 注入发生在创建角色模板之前，确保技能/状态/场地可被引用

4. **创建四类 registry**
   - customEffectExecutor
   - commandRule
   - tickSystem
   - attackOutcomeRule

5. **创建 mod runtime**
   - `createModRuntime({ mods, registries, appendSystemLog, logger })`

6. **接线到引擎生命周期**
   - `start()` 前触发 setup
   - `stop()` 后触发 teardown
   - 额外细节：当引擎处于 `ended` 再次 start 时，会先 teardown 再 setup（避免历史注册残留）

7. **接线到运行主链路**
   - command 校验：统一经过 mod command rule evaluator（玩家/AI/事件入口一致）
   - tick 执行：每 tick 在 `enqueueCastCompletionEvents` 后、`processEventQueue` 前运行 mod tick systems
   - DamageApply 判定：attack outcome evaluator 在伤害结算前判断暴击/闪避

### 关键运行语义（必须理解）

- setup 幂等：重复 start 不会重复 setup
- teardown 逆序：后 setup 的先 teardown
- setup 失败：该 mod 跳过，但后续 mod 继续
- tick sameTick：tick system 入队事件会在本 tick 被 `processEventQueue` 消费

---

## 12.5 发现、校验、排序：可加载列表如何产生

### 12.5.1 发现（discover）

- 入口模式：`/src/mods/**/index.ts`
- 发现时会跳过 runtime 自身目录（避免把 runtime 工具代码当 mod）
- 导出解析优先级：
  1. `default`
  2. `mod`
  3. 整个模块对象

### 12.5.2 manifest 校验（validate）

必填字段：

- `manifest.id`
- `manifest.version`
- `manifest.apiVersion`
- `setup`（函数）

归一化规则：

- `order` 默认 `0`
- `dependsOn` 默认 `[]`，会去重

错误与告警示例：

- manifest 字段类型/空值非法 -> error
- `dependsOn` 自依赖 -> error
- 重复声明同一依赖 -> warning + 自动去重
- 重复 mod id -> error，重复 id 的条目全部排除

> 说明：当前实现会校验 `apiVersion` 是非空字符串，但不在 loader 阶段做版本兼容门禁（例如不强制与运行时常量比对）。

### 12.5.3 排序与依赖（sort）

排序和约束同时生效：

1. 先按 `order asc`
2. 再按 `id asc`
3. 并满足 `dependsOn` 的拓扑约束

异常处理：

- 缺失依赖：error + 该 mod 排除
- 循环依赖：error + 环内 mod 排除

---

### 12.5.4 Mod data 扩展（skills/statusEffects/fieldEffects）

`AtbMod.data` 支持以 **append-only** 方式追加技能、状态效果与场地效果：

```ts
const mod: AtbMod = {
  manifest: { /* ... */ },
  data: {
    skills: { mode: 'append', items: [/* Skill[] */] },
    statusEffects: { mode: 'append', items: [/* StatusEffect[] */] },
    fieldEffects: { mode: 'append', items: [/* FieldEffectDefinition[] */] },
  },
  setup() { /* ... */ },
}
```

关键语义：

- 仅允许 `mode: 'append'`，不支持 replace。
- 合并顺序严格遵循 `sortedMods`，确保依赖/排序语义在数据层也生效。
- 注入发生在 `createDefaultParticipants()` 之前，角色模板校验/技能查找可见 mod data。
- 非法结构会生成 `[mod-loader]` 错误日志，并跳过该 block。

---

## 12.6 四类 Registry 的统一语义（重点）

四类 registry 的行为模型是一致的：

- `register(id, handler, options?)`
- `get(id)` / `listEntries()` / `clear()`
- 返回值包含 `status` 与 `unregister`

### 覆盖语义（不仅 custom executor）

`customEffectExecutorRegistry`、`commandRuleRegistry`、`tickSystemRegistry`、`attackOutcomeRuleRegistry` 均遵循：

- 默认 `override=true`
- `override=true`：后注册覆盖先注册
- `override=false`：若已存在，返回 `skipped`

在 `createModRuntime` 中：

- 每次注册得到的 `unregister` 会被收集
- teardown 时自动回滚注册
- setup 失败时也会先执行回滚，再继续后续 mod

这保证了：

- restart/stop/start 不会不断累积副作用
- 覆盖链可逆（移除新注册后可恢复旧注册）

---

## 12.7 运行期扩展链路（按主链路拆开看）

> 本节把原先“12.6 Custom Effect 主链路”下混合的内容拆成三条清晰链路，便于排障与扩展。

### 12.7.1 Custom Effect 链路

1. 类型层
   - `SkillEffect.type` 支持 `'custom'`
   - `SkillEffect.executorId?: string`

2. 数据校验层
   - `src/data/skills/skillValidation.ts`
   - 当 `type='custom'` 时，`executorId` 必填

3. 执行分发层
   - `src/engine/events/skillEffects/executors/dispatch.ts`
   - `effect.type==='custom'` 时，按 `executorId` 从 `customEffectExecutorRegistry` 查执行器

4. 失败降级
   - 缺失 executorId -> failure result
   - executor 未注册 -> failure result
   - executor 运行抛错 -> failure result
   - 只影响当前 effect，不中断整场战斗

并且仍遵守 cast session 的既有语义（例如 `continueOnFail`）。

#### FieldState 扩展点（custom executor 常见用法）

`BattleEventHandlerContext` 提供：

- `getFieldState(): FieldState | null`
- `setFieldState(next): SetFieldStateResult`
- `clearFieldState(reason?): FieldState | null`

推荐模式：

1. 组装完整 `FieldState`
2. 调 `setFieldState(next)`
3. 按 `replaced/previous` 输出场地切换日志（`topic: 'field.state'`）

内置示例：

- `src/mods/builtInMods/fieldEffect/executors/applyFieldState.ts`
- `executorId = mod.fieldEffect.applyFieldState`

说明：`examples/demo-custom-effect` 现仅保留最小教学示例（`demo.boostActionGauge`），
真实场地内容由 built-in mod `mod.fieldEffect` 提供。

---

### 12.7.2 Command Rule 链路

`registerCommandRule(ruleId, rule)` 的返回语义：

- `false`：阻断（兼容旧语义）
- `{ blocked: true, reason?: string }`：阻断并携带原因
- 其他（`true/null/undefined`）：放行

运行时行为：

1. `createModCommandRuleEvaluator` 按注册顺序执行 rule
2. 任意 rule 阻断即返回失败码：`mod_rule_blocked`
3. reason 为空时会生成默认文案
4. rule 抛错会记录日志并跳过该 rule，后续 rule 继续

接入点：

- `validateCommand()` 主链
- `SkillCastStart` 事件处理
- 敌方 AI 下指令校验
- `BattleEngine.validateCommand()`（供 UI 预校验复用）

---

### 12.7.3 Tick System 链路

`registerTickSystem(systemId, system)` 的 payload 包含：

- `participants`（可变引用，可直接改角色状态）
- `createEvent` / `enqueueEvent`
- `appendSystemLog`
- `getFieldState` / `setFieldState` / `clearFieldState`

执行时序：

- 每 tick 在 `enqueueCastCompletionEvents` 后执行
- 在 `processEventQueue` 前执行
- 因此入队事件是 **sameTick 生效**

失败隔离：

- 单个 tick system 抛错仅影响自身
- 错误会写入 mod logger 与 `[mods]` 系统日志
- 其余系统与主循环继续执行

---

### 12.7.4 Attack Outcome（命中/暴击/闪避）链路

`registerAttackOutcomeRule(ruleId, rule)` 的运行语义：

1. `createModAttackOutcomeEvaluator` 会按注册顺序执行 rule
2. **第一个返回非 null 结果的 rule 即终止**（后续规则不再执行）
3. rule 抛错会记录日志并跳过该 rule，后续规则继续

payload 关键字段：

- `event / attacker / target / skill / effect`
- `hitRateBonus / forceHit`
- `getSettingValue`

result 关键字段：

- `evaded`：true 时触发 `onAttackMiss`，并返回 per-target 失败码 `evaded`
- `critical` + `outgoingMultiplier`：在 DEF 扣减前乘入 m2，并触发 `onCritical`
- `metadata`：用于日志与结算结果输出

接入点：`DamageApply` handler 在伤害结算前调用 `evaluateAttackOutcome`。

---

## 12.8 日志与可观测性（排障入口）

日志分两层：

1. 控制台日志
   - `[mod-loader] ...`
   - `[mod-runtime] ...`

2. 战斗系统日志
   - 前缀 `[mods] ...`
   - `topic: 'mod.runtime'`

建议“必须留痕”的节点：

- discovery 结果与排序结果
- manifest 校验错误
- 覆盖行为（谁覆盖了谁）
- setup/teardown 成功与失败
- custom executor 未注册与执行异常
- command rule / tick system 执行异常

---

## 12.9 给维护者的改动建议

### 新增 registry 能力时

- 先扩展 `src/mods/runtime/registry/*`
- 在 `ModSetupContext` 暴露受控注册 API
- 在 `createModRuntime.ts` 接入自动回滚（unregister 收集与 teardown）

### 扩展 engine 集成时

- 生命周期与组装逻辑优先放在 `integration/*`
- 避免将 mod 特化逻辑散落到 `battleEngine.ts`

### 保持“局部失败，全局继续”

- 任意 mod 扩展失败都不应拖垮主循环
- 失败必须可观测（console + system log）

---

## 12.10 回归清单（mod 相关）

每次改动建议至少验证：

1. `npm run type-check` 通过
2. 重复 mod id / 缺失依赖 / 循环依赖均有明确错误
3. setup 抛错不影响后续 mod 加载
4. `stop/start` 与 `ended -> start` 不会重复累积注册副作用
5. 四类 registry 覆盖语义一致（默认后加载覆盖前加载）
6. custom executor 未注册/执行异常时，仅当前 effect 失败
7. cast session 聚合无回归（`resultsByEffectId` / `orderedResults`）
8. command rule 阻断码固定为 `mod_rule_blocked`，UI 与运行时原因一致
9. tick system 每 tick 触发，入队事件 sameTick 生效，单系统异常不拖垮主循环
10. attack outcome rule 异常只影响自身，`onAttackMiss/onCritical` hook 正常触发
11. teardown 逆序执行且能恢复被覆盖前的注册项

---

## 12.11 相关文档

- Mod 作者文档：`modder_docs/mod-system-v1.md`
- 代码地图：`developer_docs/02-codebase-map.md`
- 事件链路：`developer_docs/05-event-pipeline.md`
- 开发约束：`developer_docs/07-dev-guidelines.md`
- 实操清单：`developer_docs/08-playbooks.md`
