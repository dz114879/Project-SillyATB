# 07. 开发风格

> 目标：在保证功能正确的前提下，做到 **可维护、可复现、可回放、可扩展**。

---

## 7.1 快速执行清单（每次改动前先过一遍）

1. **先找单一真源（SSOT）**，只在真源改规则。
2. **优先局部改动**，不要跨文件做无关重构。
3. **禁止 `any`**，补齐类型与联合分支。
4. **排序必须稳定且可解释**（例如：`AGI desc + id asc`）。
5. **关键分支要可观测**（需要时写 `appendSystemLog`）。
6. **UI 与引擎规则同源**，不要维护两套业务判定。
7. **新增限制优先“规则化接入”**，不要堆 if-else。

---

## 7.2 核心编码原则

1. **强类型优先**
   - 不引入 `any`。
   - 新增字段时同步更新类型定义、构建入口、重置/结算逻辑。

2. **早返回优先**
   - handler/system 先做合法性检查，再进入主逻辑。

3. **最小侵入**
   - 优先改动当前职责文件。
   - 非必要不改公共接口与跨层结构。

4. **确定性优先**
   - 涉及排序必须固定 tie-breaker。
   - 不允许依赖对象遍历“偶然顺序”表达业务语义。

5. **可观测性优先**
   - 关键失败路径、降级路径、自动跳过路径应可在系统日志中定位。

---

## 7.3 单一真源与功能落点

- “施法合法性 / 阻断规则（玩家与 AI 共用）”  
  -> `src/engine/systems/commandSystem.ts`（入口） + `src/engine/systems/command/*`（实现）

- “随 Tick 变化的核心规则”  
  -> `src/engine/systems/*`

- “事件处理主逻辑”  
  -> `src/engine/events/handlers/*`

- “静态模板数据（技能/状态/角色）”  
  -> `src/data/registry/*` + `src/customData/*`

- “UI 展示与交互编排”  
  -> `src/store/*` + `src/app/battle/*`

- “Mod 行为扩展（executor/rule/system）”  
  -> `src/mods/runtime/*`

---

## 7.4 指令校验规则链约定

### 7.4.1 编排职责

`validateCommand` 只做编排：

- 准备 `CommandValidationExecutionContext`
- 按固定顺序执行规则
- 返回首个失败
- 内置规则通过后再执行 mod 规则

### 7.4.2 固定执行顺序（当前实现）

内置规则顺序（`COMMAND_VALIDATION_RULES`）：

1. `validateCasterAvailabilityRule`
2. `validateCasterChargeStateRule`
3. `validateSkillAndCooldownRule`
4. `validateResourceRule`
5. `validateStatusControlRule`
6. `validateTargetsRule`
7. `validateRangeRule`

然后才执行：

8. `evaluateModCommandRules`（如有）

> 禁止随意变更顺序。顺序变化会直接影响失败原因的可预测性与 UI 提示一致性。

### 7.4.3 `ignoreChargeState` 语义

- `ignoreChargeState=true` 仅跳过 `validateCasterChargeStateRule`。
- 不影响冷却、资源、状态限制、目标合法性、距离等其他规则。

### 7.4.4 规则职责边界

- 每条规则只负责一个失败原因。
- 规则函数应尽量无副作用：
  - 不扣资源
  - 不入队事件
  - 不改 runtime
- 副作用放在 handler 成功路径。

---

## 7.5 UI 与引擎一致性约定

1. `skillAvailability` 不得复制独立业务规则；必须复用 command 校验结果。
2. UI 禁用原因 code 必须与 command 校验 code 对齐。
3. 玩家与 AI 使用同一套 command 语义，避免双标。

### 7.5.1 目标预览/自动选目标一致性

- 技能可用性预览与自动选目标应以 command 规则同源。
- 单体目标自动选择/回退规则必须稳定、可复现。
- 推荐统一复用 `resolvePreviewTargetIds` 语义（距离升序，再 `id` 升序）。

> 约束：后续新增逻辑不要再引入与 command 预览不同的“另一套单体目标排序”。

---

## 7.6 Hook 与事件 Modifier 语义（重要澄清）

`src/engine/hooks/*` 下有两类机制，职责不同：

1. **HookBus（`hookBus.ts`）**
   - 用于观测与副作用扩展。
   - 不承担主流程 veto。
   - handler 抛错会被吞掉，不中断主流程。

2. **ModifierPipeline（`pipeline.ts`）**
   - 用于事件级修改/取消（可 veto）。
   - 可返回 `{ event }` 修改事件，或 `{ cancelled: true }` 取消事件。

> 结论：
> - “观测扩展”走 HookBus。
> - “事件变换/阻断”走 ModifierPipeline。

---

## 7.7 运行时可变与克隆边界

- 引擎内部允许受控可变（性能优先）。
- 输入模板（技能/状态/角色预设）读取后必须 clone，避免共享引用污染。
- 快照输出给 UI 前应做隔离拷贝。
- 新增状态/字段时，至少同步：
  - 类型定义（`src/domain/battle/types/*`）
  - 数据构建入口（`src/data/registry/*`）
  - 结算/重置路径（相关 system/runtime）

---

## 7.8 Data Registry / customData 约定

1. 引擎与业务读取技能/状态/默认参战者统一走 `@/data/registry`。
2. `data/skills/commonSkills.ts`、`data/statusEffects/commonStatusEffects.ts` 是“内置模板源”，不是引擎/UI 直接入口。
3. 自定义数据统一放 `src/customData/`：
   - `skills.ts`
   - `statusEffects.ts`
   - `allies.ts`
   - `enemies.ts`
4. 使用 `mode: 'append' | 'replace'` 控制合并语义。
5. 资源清单统一从 `@/customData/assets` 导入。

---

## 7.9 敌方 AI 配置约定

- 敌方 AI 配置内嵌在 `EnemyCharacterTemplate.ai`。
- 运行时统一经过 `normalizeEnemyCastAiConfig` 归一化（`src/engine/ai/policy.ts`）。
- `src/engine/ai/config.ts` 仅保留兼容导出；新逻辑不再堆到兼容层。

---

## 7.10 Mod 扩展约定（v1）

### 7.10.1 职责分离

- `customData/*`：静态模板数据
- `mods/*`：运行时行为扩展

### 7.10.2 分层与接入

新增 mod 能力优先放 `src/mods/runtime/*`：

- `loader`（发现/校验/排序）
- `registry`（注册表）
- `integration`（与 engine 主链路接线）

避免在 `battleEngine.ts` 直接堆细节逻辑。

### 7.10.3 生效顺序与覆盖语义

- 加载顺序：`order asc -> id asc`，并满足 `dependsOn` 拓扑约束。
- 缺失依赖 / 循环依赖 / 重复 mod id：会被跳过并记录错误。
- 三类 registry（customEffectExecutor / commandRule / tickSystem）统一语义：
  - 默认 `override=true`（后注册覆盖前注册）
  - `override=false` 且已存在时返回 `skipped`

### 7.10.4 失败降级（不拖垮主循环）

以下扩展点均需失败隔离：

- custom effect executor
- mod command rule
- mod tick system

要求：

- 失败仅影响当前扩展执行，不中断主循环。
- 必须记录可定位日志（系统日志 + 控制台错误）。
- 保持 cast session 等既有流程语义不变（如 `continueOnFail`）。

### 7.10.5 生命周期可重入

- mod setup/teardown 必须可重入。
- `restartBattle` 不应产生重复注册与重复副作用。

---

## 7.11 可观测性与日志约定

1. 关键失败/降级路径优先写 `appendSystemLog`。
2. 文案应包含可定位信息（角色、技能、规则 id、mod id 等）。
3. HookBus 内部异常默认吞掉且不自动打系统日志；若需要排障信息，请在 hook handler 内自行记录。

---

## 7.12 UI 样式实现约定（Tailwind-first）

1. 布局、间距、排版、边框、圆角、基础交互状态优先 Tailwind utilities。
2. 以下场景可用普通 CSS（scoped 或 `src/app/battle/styles/*.css`）：
   - utility class 过长导致可读性明显下降
   - `@keyframes`、伪元素、复杂定位、复杂滤镜等
3. 主题视觉值优先复用 `var(--atb-*)` design tokens，避免长期硬编码。
4. 复杂样式集中在局部 CSS，避免模板中堆过长 class 串。
5. 保持最小侵入：先 utility，后 CSS；先局部，后全局。

---

## 7.13 提交前自检

- [ ] 没有引入 `any`
- [ ] 规则修改发生在 SSOT，而不是 UI 临时分支
- [ ] 排序逻辑稳定且有明确 tie-breaker
- [ ] 失败路径有足够日志可回放
- [ ] UI 提示 code 与引擎失败 code 对齐
- [ ] 新增扩展点遵循 loader/registry/integration 分层
- [ ] 未做无关重构，改动范围可解释
