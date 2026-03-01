# Mod System v1（ATB）

> 面向 Mod 作者与：如何在 `src/mods` 下编写**可发现、可校验、可排序、可覆盖、可回滚**的本地 Mod。

---

## 0. 适用范围（

Mod System v1 是**本地构建期能力**：

- ✅ 支持：
  - Mod 发现（`src/mods/**/index.ts`）
  - Manifest 校验
  - 依赖 + 排序
  - setup / teardown 生命周期
  - Mod data 追加技能/状态效果/场地效果（append-only）
  - custom effect executor 扩展
  - command rule 扩展
  - tick system 扩展
  - attack outcome rule（命中/暴击/闪避）扩展
- ❌ 不支持：
  - 远程下载
  - 热更新
  - 沙箱隔离

---

## 1. 快速上手

1. 新建目录，例如：`src/mods/examples/your-mod/`
2. 新建 `index.ts`，导出一个 `AtbMod`（推荐 `default export`）
3. 填写 `manifest`（`id/version/apiVersion` 必填）
4. 在 `setup(context)` 中调用注册 API
5. 在 `src/mods/enabledMods.ts` 中导入并加入 `enabledMods`（如有设置项，合并到 `enabledModSettings`）
6. 运行 `npm run type-check`
7. 启动 `npm run dev`，观察控制台与系统日志中的 `[mod-loader]` / `[mod-runtime]` / `[mods]`

补充说明（启用与设置注入）：

- `enabledMods` 是 **显式白名单**，只有加入列表的 mod 才会被引擎加载。
- `enabledModSettings` 会被合并进设置目录（`battleSettings.catalog.ts`），用于在 UI 中展示 mod 设置项。
- 从 `enabledMods` 移除 mod 后，对应设置不会继续保留。

最小模板：

```ts
import {
  MOD_RUNTIME_API_VERSION,
  type AtbMod,
} from '@/mods/runtime/types'

const mod: AtbMod = {
  manifest: {
    id: 'author.my-mod',
    version: '1.0.0',
    apiVersion: MOD_RUNTIME_API_VERSION,
    order: 0,
    dependsOn: [],
    name: 'My Mod',
    description: '说明文字',
  },
  setup(context) {
    context.log('info', 'setup called')

    return () => {
      context.log('info', 'teardown called')
    }
  },
}

export default mod
```

---

## 2. 发现、校验、排序：确定性规则

### 2.1 发现规则

运行时会扫描：

- `src/mods/**/index.ts`
- 自动排除：`src/mods/runtime/**`

导出解析顺序：

1. `default`
2. `mod`（兼容）
3. 整个模块对象（不推荐）

> 建议始终使用 `default export`，可读性最好。

### 2.2 Manifest 字段约定

```ts
interface ModManifest {
  id: string
  version: string
  apiVersion: string
  order?: number
  dependsOn?: string[]
  name?: string
  description?: string
}
```

字段说明：

- `id`：必填，非空，必须全局唯一
- `version`：必填，非空
- `apiVersion`：必填，非空（建议使用 `MOD_RUNTIME_API_VERSION`）
- `order`：可选，默认 `0`，必须是有限数字
- `dependsOn`：可选，默认 `[]`，必须是字符串数组，不能依赖自己，重复项会去重并告警
- `name/description`：可选展示字段

> 注意：当前 v1 会校验 `apiVersion` 非空，但**不会强制比对具体版本值**。建议始终使用 `MOD_RUNTIME_API_VERSION`。

### 2.3 排序与依赖规则

排序流程：

1. 基础排序：`order asc -> id asc`
2. 叠加依赖拓扑约束（`dependsOn`）

错误行为：

- 缺失依赖：对应 mod 被跳过并报错
- 循环依赖：环上的 mod 被跳过并报错
- 重复 mod id：冲突 id 的 mod 全部跳过并报错

---

### 2.4 Mod data 扩展（skills/statusEffects/fieldEffects）

当你只需要“追加技能/状态/场地效果数据”时，可以使用 `mod.data`：

```ts
const mod: AtbMod = {
  manifest: { /* ... */ },
  data: {
    skills: {
      mode: 'append',
      items: [/* Skill[] */],
    },
    statusEffects: {
      mode: 'append',
      items: [/* StatusEffect[] */],
    },
    fieldEffects: {
      mode: 'append',
      items: [/* FieldEffectDefinition[] */],
    },
  },
  setup() {
    // 可选：没有运行期扩展也可以留空
  },
}
```

规则说明：

- 仅支持 `mode: 'append'`，不允许 replace。
- 合并顺序严格跟随 `dependsOn + order` 的排序结果。
- 数据注入在引擎创建前完成，角色模板校验和技能查找会看到 mod 数据。
- 若角色模板引用了 mod data 技能/场地效果但 mod 被关闭，对应数据不会注入（技能引用会被忽略并在控制台警告）。
- 如果你只做数据追加，可以不注册任何运行期扩展点。

---

## 3. setup API（ModSetupContext）

```ts
interface ModSetupContext {
  manifest: NormalizedModManifest
  appendSystemLog(message: string, meta?: BattleLogMeta): void
  log(level: 'info' | 'warn' | 'error', message: string, error?: unknown): void

  registerCustomEffectExecutor(executorId, executor, options?)
  registerCommandRule(ruleId, rule, options?)
  registerTickSystem(systemId, system, options?)
  registerAttackOutcomeRule(ruleId, rule, options?)
}
```

### 3.1 注册覆盖策略（重要）

三个 `register*` API 都支持 `options.override?: boolean`：

- 默认 `override = true`
- 同名已存在且 `override = false`：跳过注册
- 同名已存在且 `override = true`：覆盖旧注册

### 3.2 teardown 与自动回滚

`setup` 可返回 teardown：

```ts
setup(context) {
  // register...
  return () => {
    // 可选：自定义清理
  }
}
```

同时系统会自动回滚本 mod 的注册（unregister）：

- 覆盖过别人时，卸载会恢复前一个注册
- stop / reset / ended->start 都会触发 teardown
- teardown 顺序为逆序（LIFO）

---

## 4. 扩展点 1：Custom Effect

### 4.1 技能侧声明

```ts
{
  id: 'e_demo_boost',
  type: 'custom',
  eventType: 'SkillEffectApply',
  executorId: 'demo.boostActionGauge',
  payload: { delta: 25 },
}
```

约束：

- `type === 'custom'` 时，`executorId` 必填（数据校验阶段会报错）

### 4.2 运行时 executorId 解析优先级

运行期优先级：

1. `runtimePayload.executorId`
2. `effect.executorId`

可用于高级场景（动态切换执行器）。

### 4.3 Mod 侧注册

```ts
import type { AtbMod } from '@/mods/runtime/types'

const mod: AtbMod = {
  manifest: { /* ... */ },
  setup(context) {
    context.registerCustomEffectExecutor('demo.boostActionGauge', (payload) => {
      return {
        kind: 'resolved',
        result: /* createCustomResolvedResult(...) */,
        metadata: { customExecutorId: 'demo.boostActionGauge' },
      }
    })
  },
}
```

### 4.4 失败降级行为

custom effect 失败不会中断主战斗循环，常见失败码：

- `custom_executor_id_required`
- `custom_executor_not_registered`
- `custom_executor_runtime_error`

---

## 5. 扩展点 2：Command Rule（阻断规则）

### 5.1 注册示例

```ts
context.registerCommandRule('demo.block-low-hp', ({ caster }) => {
  if (!caster) return true

  if (caster.HP > 100) {
    return true
  }

  return {
    blocked: true,
    reason: 'HP 过低，禁止施放该技能。',
  }
})
```

返回语义：

- `true / null / undefined / void`：放行
- `false`：阻断（兼容旧布尔写法）
- `{ blocked: true, reason?: string }`：阻断并附原因

阻断后返回校验码：`mod_rule_blocked`。

### 5.2 生效时机（重要澄清）

command rule 参与的是**运行期命令校验链**（`validateCommand`）：

- 玩家发指令会走
- 事件入口（如 SkillCastStart）会走
- AI 真实下发命令时会走

但 AI 的“技能预选/预筛选”阶段并不完整走 mod rule，可能出现：

- AI 先选到某技能
- 最终下发时被 `mod_rule_blocked` 拦截

这是当前 v1 的预期行为。

---

## 6. 扩展点 3：Tick System（每 tick 行为）

### 6.1 注册示例

```ts
context.registerTickSystem('demo.tick-log', ({ currentTick, participants, appendSystemLog }) => {
  if (currentTick % 60 !== 0) {
    return
  }

  const aliveCount = participants.filter((participant) => !participant.isDefeated).length
  appendSystemLog(`[demo] 当前存活角色：${aliveCount}`)
})
```

### 6.2 payload 能力

- `participants`（可变引用）
- `createEvent` / `enqueueEvent`
- `appendSystemLog`
- `getFieldState` / `setFieldState` / `clearFieldState`

### 6.3 时序保证

每 tick 内：

1. 先执行 tick systems
2. 再执行 `processEventQueue`

因此 tick system 当 tick 入队事件属于 **sameTick**，会在本 tick 被处理。

### 6.4 异常隔离

某个 tick system 抛错会记录日志并跳过该 system，本 tick 主循环继续。

---

## 7. 扩展点 4：Attack Outcome（命中/暴击/闪避）

Attack Outcome 规则用于在 `DamageApply` 阶段决定命中结果：

- 返回 `evaded: true`：目标闪避，伤害不结算
- 返回 `critical: true`：暴击，`outgoingMultiplier` 会在 DEF 扣减前乘入 m2
- 返回 `null/undefined`：放行给后续规则或回到默认命中

注册示例：

```ts
context.registerAttackOutcomeRule('demo.hit-agi', ({ attacker, target, forceHit }) => {
  if (forceHit) {
    return null
  }

  const diff = attacker.computedStats.HIT - target.computedStats.AGI

  if (diff < 0) {
    return { evaded: true, metadata: { diff } }
  }

  if (diff > 0) {
    return { critical: true, outgoingMultiplier: 2, metadata: { diff } }
  }

  return null
})
```

执行语义：

- evaluator 按注册顺序执行规则，**第一个返回非 null 结果即停止**
- rule 抛错会记录日志并跳过该 rule

---

## 8. 全局场地效果（FieldState）建议写法

在 custom executor 中通过 `payload.context` 操作：

- `getFieldState()`
- `setFieldState(next)`
- `clearFieldState()`

`setFieldState(next)` 返回：

```ts
{ replaced: boolean; previous: FieldState | null }
```

建议 payload 结构（优先使用 `effectId`，名称/图标/描述从 registry 读取）：

```ts
payload: {
  effectId: 'emerald_domain',
  durationType: 'tick', // 或 'infinite'
  remaining: 4,
}
```

> 兼容提示：旧字段 `fieldId/fieldName/iconId` 仍能被识别，但会逐步迁移为 `effectId`。

图标资源建议：

- 素材：`src/assets/field-effects/`
- 映射：`assetManifest.fieldEffectIcons`

---

## 9. 推荐调试清单（给 Agent）

1. 看控制台：`[mod-loader]` / `[mod-runtime]`
2. 看战斗日志：`[mods] ...`
3. 覆盖测试：两个 mod 注册相同 id，验证后者覆盖
4. `override:false` 测试：验证跳过注册
5. commandRule 测试：触发 `mod_rule_blocked`，核对 reason
6. tickSystem 测试：验证 sameTick 入队生效
7. 异常测试：rule/tick/executor 抛错后主循环持续
8. 生命周期测试：`stop -> start` / `ended -> start` 验证 teardown+setup

---

## 10. 参考示例

- `src/mods/builtInMods/fieldEffect/`（真实场地内容示例：data + custom executor）
- `src/mods/examples/demo-custom-effect/`
- `src/mods/examples/demo-command-rule/`
- `src/mods/examples/demo-tick-system/`
- `src/mods/examples/demo-empty-lifecycle/`

---

## 11. AI Coding Agent 专用执行模板

在自动生成 Mod 时，建议按以下顺序执行：

1. 生成目录与 `index.ts`
2. 生成 manifest（唯一 `id`）
3. 仅实现一个扩展点并最小可跑（先 custom 或 commandRule 或 tickSystem）
4. 添加 teardown（即使为空）
5. 本地执行：`npm run type-check`
6. 本地运行：`npm run dev`
7. 读取日志确认注册成功
8. 再增量添加第二、第三扩展点

> 原则：每次只引入一种新行为，先验证再叠加，降低排错成本。
