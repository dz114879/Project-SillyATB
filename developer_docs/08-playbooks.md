# 08. 常见改动

> 默认工作流：
>
> 1. **定位单一真源（SSOT）**
> 2. **仅在真源改规则**
> 3. **补齐 UI / i18n / 日志映射**
> 4. **跑 type-check 与回归清单**

---

## 8.1 新增技能

### 8.1.1 最小改动路径

1. 在 `src/customData/skills.ts` 的 `customSkills.items` 中新增 `Skill`
2. 选择合并模式：
   - `mode: 'append'`：追加到内置技能库后
   - `mode: 'replace'`：完全替换技能库
3. （可选）在角色模板中挂载技能：
   - `src/customData/allies.ts`
   - `src/customData/enemies.ts`
4. 运行 `npm run type-check`

---

### 8.1.2 何时不需要新增 handler

若 `effects[].type` 属于以下内置类型，通常**无需新增 handler**：

- `damage`
- `heal`
- `applyStatus`
- `removeStatus`
- `dispelStatus`
- `interrupt`
- `move`
- `moveSelf`
- `moveEnemy`
- `adjustActionGauge`
- `adjustMoveGauge`
- `learnSkill`
- `forgetSkill`

若引入新 `type`，见 [8.4](#84-新增事件类型) 的 handler + dispatcher 注册流程。

---

### 8.1.3 必填与链路字段（强烈建议）

- 每个 `effects[]` 必须填写唯一 `effect.id`
  - 同技能内重复 `effect.id` 会在 `validateSkillLibrary` 阶段直接抛错
- 按需配置：
  - `continueOnFail`：当前 effect 失败后是否继续执行后续步骤
  - `resultRefs`：读取前序 effect 结果（支持 `path`）
  - `waitPolicy`：当前版本实际以 `resolved` 推进（`accepted` 为预留语义）

> 说明：`resultRefs` 引用失败会让当前 effect 失败，并遵循 `continueOnFail` 的终止语义。

---

### 8.1.4 custom effect 关键约束（已修正）

当 `type = 'custom'` 时：

1. **必须提供 `executorId`**
   - 缺失会在技能库校验阶段报错（`validateSkillLibrary`）
2. 运行时会尝试在 mod runtime 中按 `executorId` 查找 executor
3. 错误分支语义：
   - `custom_executor_id_required`：运行时缺失 `executorId`
   - `custom_executor_not_registered`：有 `executorId` 但未注册
   - `custom_executor_runtime_error`：executor 执行抛错

> 约定：custom effect 的失败只影响当前 effect，不应中断整场战斗。

---

### 8.1.5 技能配置示例（可直接复制改 ID）

```ts
import type { Skill } from '@/domain/battle/types'

export const EFFECT_EXAMPLE_SKILLS: Skill[] = [
  {
    id: 'skill_step_dash',
    name: '踏前一步',
    tags: ['movement'],
    minRange: 0,
    maxRange: 0,
    cooldownTick: 2,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: true,
    targetType: 'self',
    cost: { mp: 0 },
    effects: [{ id: 'e_move_self', type: 'moveSelf', eventType: 'SkillEffectStep', distanceDelta: 120 }],
  },
  {
    id: 'skill_push_enemy',
    name: '击退',
    tags: ['control'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 3,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleEnemy',
    cost: { mp: 5 },
    effects: [{ id: 'e_move_enemy', type: 'moveEnemy', eventType: 'SkillEffectStep', distanceDelta: 160 }],
  },
  {
    id: 'skill_boost_action',
    name: '激发行动',
    tags: ['support'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 4,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleAlly',
    cost: { mp: 8 },
    effects: [{ id: 'e_adjust_action', type: 'adjustActionGauge', eventType: 'SkillEffectStep', delta: 35 }],
  },
  {
    id: 'skill_drain_move',
    name: '迟滞步伐',
    tags: ['control'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 4,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleEnemy',
    cost: { mp: 8 },
    effects: [{ id: 'e_adjust_move', type: 'adjustMoveGauge', eventType: 'SkillEffectStep', delta: -30 }],
  },
  {
    id: 'skill_teach_guard',
    name: '战术传授',
    tags: ['support'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 6,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleAlly',
    cost: { mp: 12 },
    effects: [{ id: 'e_learn_skill', type: 'learnSkill', eventType: 'SkillEffectStep', skillId: 'skill_guard' }],
  },
  {
    id: 'skill_forget_spell',
    name: '失忆咒',
    tags: ['control'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 6,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleEnemy',
    cost: { mp: 12 },
    effects: [{ id: 'e_forget_skill', type: 'forgetSkill', eventType: 'SkillEffectStep', skillId: 'skill_fireball' }],
  },
  {
    id: 'skill_legacy_push',
    name: '旧版击退（兼容 move）',
    tags: ['legacy'],
    minRange: 0,
    maxRange: 280,
    cooldownTick: 3,
    castTimeTick: 0,
    recoveryTick: 0,
    canMoveWhileCast: false,
    targetType: 'singleEnemy',
    cost: { mp: 5 },
    effects: [{ id: 'e_move_legacy', type: 'move', eventType: 'SkillEffectStep', moveAction: { type: 'knockback', distance: 120 } }],
  },
]
```

> 伤害/治疗建议同时配置：`basePower`、`scalingFormula`、`tags`。
> 兼容期可保留 `power`；旧状态的 `eventModifiers` 仍可能改写 `power`，与新阶段倍率可能叠加。

---

## 8.2 新增状态效果

### 8.2.1 最小改动路径

1. 在 `src/customData/statusEffects.ts` 的 `customStatusEffects.items` 中定义状态模板
2. 通过技能 `applyStatus` 引用 `statusEffectId`
3. 合并模式：
   - `mode: 'append'`
   - `mode: 'replace'`

---

### 8.2.2 可配置扩展字段

- 显示：`visible`
- 叠层：`stacking / stacks`
- 显式阶段倍率：`directEffectModifiers`（`affect + appliesTo + multiplier + tags/matchMode`）
- 事件兼容修饰：`eventModifiers`
- 周期：`periodic`
- 控制：`control`
- 免疫：`immunity`
- 触发：`triggers`

---

### 8.2.3 涉及新 stat 的同步点（已修正路径）

若状态影响到新数值 stat，至少同步：

- `CharacterBaseStats`（类型定义）
- `src/engine/systems/status/statusShared.ts`（`BASE_STAT_KEYS`）
- `src/engine/systems/status/statusStatModifiers.ts`
- `src/engine/systems/status/statusSanitizer.ts`
- （必要时）`src/engine/systems/status/statusEventModifiers.ts` 对 payload 映射

---

## 8.3 指令可用性与 UI 一致性

### 8.3.1 单一真源原则

- 指令合法性规则只在 `validateCommand`（command system）中维护
- UI 可用性应复用 command 校验结果，不要自建第二套规则

---

### 8.3.2 落地改动点（已修正）

1. 调整/新增规则：`commandSystem.validateCommand` 链路
2. UI 可用性：`validateSkillAvailabilityByCommandRules`
3. code -> 文案映射：
   - `src/app/battle/composables/commandPanel/useCommandPanelAvailability.ts`
4. i18n 同步：
   - `src/locales/zh-CN/*.ts`
   - `src/locales/en-US/*.ts`

> 原则：command 校验是 SSOT，避免 UI/引擎规则漂移。

---

## 8.4 新增事件类型

1. 在 `src/domain/battle/enums.ts` 的 `BATTLE_EVENT_TYPES` 增加类型
2. 需要时补 `SkillEffectType` / `SkillEffect` 映射
3. 新建 handler（`src/engine/events/handlers/*`）
4. 在 `src/engine/events/eventDispatcher.ts` 注册
5. 在产生日志/事件的位置 enqueue
6. 保证日志与 metadata 完整

---

## 8.5 新增/替换角色头像与立绘

1. 头像放入 `src/assets/avatars/`（支持子目录）
2. 立绘放入 `src/assets/portraits/`（支持子目录）
3. 文件名按角色 ID 命名，系统按文件名解析 `CharacterId`：
   - 推荐：`1.png`、`2.webp`
   - 兼容：`char_1.png`、`character-2.jpg`
4. 支持格式：`png / jpg / jpeg / webp / avif / gif / svg`
5. 一般无需手工改 Registry，角色模板默认走：
   - `resolveAvatarByCharacterId`
   - `resolvePortraitByCharacterId`

> 当前已是 `import.meta.glob` 自动扫描 + 文件名解析 ID，不需要手写 import 映射表。

---

## 8.6 通过 manifest 导入外链资源（头像/立绘/状态图标/技能图标/场地图标/音效）

### 8.6.1 维护位置

在 `src/customData/assetManifest.ts` 维护清单（统一由 `src/customData/assets.ts` 导出）：

- `avatars`
- `portraits`
- `statusEffectIcons`
- `skillIcons`
- `fieldEffectIcons`
- `soundEffects`

---

### 8.6.2 URL 校验与覆盖规则

1. 外链会经过 `normalizeAssetUrl` 校验
2. 仅允许协议：`http / https / data / blob`
3. 优先级：**manifest 覆盖本地扫描结果**

---

### 8.6.3 兜底规则

- 状态图标：`statusEffectId -> default_icon -> 文字占位`
- 技能图标：
  1. manifest `iconId`
  2. manifest `skillId`
  3. local `iconId`
  4. local `skillId`
  5. `default_icon`
  6. 文字占位
- 场地图标：`iconId -> fieldStateId -> default_icon -> 文字占位`

---

### 8.6.4 manifest key 约束

- `avatars/portraits` 的 key 应为有效角色 ID（正整数）
- 非法 key 会被忽略（DEV 下警告）

---

### 8.6.5 音效 key

- `castStart`（非瞬发施法开始）
- `hit`（命中）
- `fullCharge`（行动槽跨阈值充满）

---

### 8.6.6 BattleArenaStage 的容错行为

- 头像加载失败：透明占位图
- 立绘加载失败：隐藏立绘并显示战场占位文案
- 状态图标加载失败：文字占位

> 本期不支持运行时在设置面板录入 URL；manifest 变更需重启/重构建生效。

---

## 8.7 回归检查清单（建议）

### 8.7.1 状态与数值

- 周期顺序：`periodic -> tick decay`
- 叠层到上限：只刷新时长，不重置周期计数
- `enemyAction` 在敌方施放后衰减
- 移除/驱散触发 `onExpire(reason='removed')`
- 隐藏状态（`visible=false`）不应出现在状态展示区

### 8.7.2 伤害/治疗链路

- Damage 阶段为 `1 -> 2 -> 3 -> 4`，Heal 为 `1 -> 2 -> 4`
- 公式失败回退倍率 `1`，战斗不中断
- 最终伤害/治疗 `Math.round` 后 `clamp >= 0`
- `effect.tags` 缺省时回退 `skill.tags`
- 反伤无无限链（`isReflected` 生效）

### 8.7.3 链式技能与 cast session

- 技能按 `effects[]` 顺序逐步执行，不跳步
- `continueOnFail=false` 时失败终止后续步骤
- 打断/击败后，角色 `castSessionId` 应清空
- `SkillEffectStep` 必须已在 dispatcher 注册

### 8.7.4 位移 / 槽位 / 技能变更

- `moveSelf/moveEnemy`：位移增量整数化 + 边界 clamp + 双方不重叠
- `adjustActionGauge`：gauge clamp 后 `chargeState` 与阈值一致
- `adjustMoveGauge`：gauge clamp 正确
- `learnSkill`：仅可学习公共技能库技能，重复学习失败
- `forgetSkill`：遗忘当前吟唱技能会立刻打断并取消施法会话

### 8.7.5 custom effect / mod 隔离

- `type='custom'`：`executorId` 缺失应在 skillValidation 报错
- `type='custom'`：executor 未注册只影响当前 effect
- custom effect 结果写入 cast session（`resultsByEffectId`、`orderedResults`）
- mod setup 抛错后，后续 mod 仍继续加载（失败隔离）

### 8.7.6 UI 与交互

- UI 与 engine 的不可用原因 code 一致
- `ui.commandPanelVisibility=ready`：未 ready 默认隐藏；双圆环中心点击可强制展开
- 强制展开后施放任意技能，应恢复常规显示策略
- `ui.gaugeStyle` 在 `bar`/`doubleRing` 切换时，不应重复槽位或交互丢失

### 8.7.7 自动目标回退（已修正描述）

- 手动多目标回退时：选择 `id` 最小目标
- 提示文案来自 i18n `command.autoTargetFallback`
- 当前该提示会在热键施放路径追加系统日志（无固定 metadata code）

### 8.7.8 资源与启动流程

- 头像/立绘改名后仍可按 ID 正确加载；未命中仅回退，不应报错
- 启动阶段先展示分类加载页；远程资源失败记 warning，不阻塞进入战斗
- `ui.requireEnterBattleButton=false`：加载后自动进入战斗页
- `gameplay.autoStartBattle=true`：首次加载完成后按 delay 自动开始，stop/restart 不重复触发
- `ui.requireEnterBattleButton=true`：加载后显示“进入战斗”按钮；点击前不可进入战斗页
- 二者同时开启时：先点击进入，再按 delay 自动开始

---

## 8.8 配置敌方 AI 施法策略（simple / complex / distance）

统一入口：

- 内置模板：`src/data/presets/builtinCharacterTemplates.ts`
- 自定义模板：`src/customData/enemies.ts`
- 归一化：`src/engine/ai/policy.ts`

> `src/engine/ai/config.ts` 为兼容转发层（deprecated）。

---

### 8.8.1 simple：技能循环

支持循环步：

- `fixedSkill`
- `skillIdPool`
- `tagPool`（支持 `matchMode: 'any' | 'all'`）

无可用技能时，尝试 `basicSkillTags` 兜底；仍无则待命。

```ts
ai: {
  mode: 'simple',
  simple: {
    basicSkillTags: ['basic'],
    cycle: [
      { type: 'fixedSkill', skillId: 'basic_slash' },
      { type: 'skillIdPool', skillIds: ['arcane_silence', 'tripwire_snare'] },
      { type: 'tagPool', tags: ['control', 'debuff'], matchMode: 'any' },
    ],
  },
}
```

补充规则：

- 循环步只在“成功下达技能指令”后推进
- AI 与玩家共享同一套 command 校验

---

### 8.8.2 complex：优先级规则

核心字段：

- `basePriority`
- `recalcIntervalTick`（角色级）
- `rules[]`（顺序执行）
  - `set`
  - `scale`

```ts
ai: {
  mode: 'complex',
  complex: {
    basePriority: 1,
    recalcIntervalTick: 3,
    rules: [
      {
        type: 'set',
        selector: { skillIds: ['guard_ice'] },
        when: { type: 'ratio', scope: 'self', resource: 'hp', op: '<=', value: 0.35 },
        value: 100,
      },
      {
        type: 'scale',
        selector: { skillTags: ['control'], matchMode: 'any' },
        ratio: 1.5,
      },
    ],
  },
}
```

补充：全局 `gameplay.enemyAiPriorityRecalcIntervalTick` 会参与复杂模式重算间隔读取；角色 `recalcIntervalTick` 作为回退值。

---

### 8.8.3 distance：敌方距离策略（补充）

可通过 `ai.distance` 配置距离倾向：

- `aggressive`
- `balanced`
- `cautious`
- `escape`

可选策略：`modeStrategy: 'fixed' | 'conditional'`，并通过 `modeRules` 按条件切换距离模式。

---

## 8.9 新增 Mod（custom effect 示例）

1. 在 `src/mods/examples/your-mod/` 新建 `index.ts`
2. 导出 `AtbMod`，声明 `manifest`（`id/version/apiVersion` 必填）
3. 在 `setup(context)` 注册 `registerCustomEffectExecutor(executorId, executor)`
4. 在 mod 内通过 `data.skills: { mode: 'append', items: [...] }` 注入一个最小示例技能（`type: 'custom'` + 同名 `executorId`）
5. 需要默认可用时，再把该技能挂到 ally/enemy 的 `skillIds`
6. 验证：
   - dev console 有 `[mod-loader]` / `[mod-runtime]`
   - 系统日志有 `[mods]` 与 executor 运行日志
   - 战斗可释放并产出 custom result

仓库现成样例：

- `src/mods/examples/demo-custom-effect/index.ts`
- `src/mods/examples/demo-custom-effect/data/skills.ts`
- `src/mods/examples/demo-custom-effect/executors/boostActionGauge.ts`

补充规则：

- 多个 mod 注册同一 `executorId`：后加载者覆盖（并记录覆盖日志）
- 加载顺序：`order asc -> id asc`，同时满足 `dependsOn` 拓扑约束
- 从 `enabledMods` 移除该 mod 后，其 `mod.data` 注入（技能/状态/场地）会一并失效

---

### 8.9.1 Mod / customData 职责边界

- 真实可交付内容建议放 `builtInMods/*`，教学示例放 `examples/*`
- 示例技能优先随 mod 通过 `mod.data.skills` 注入
- 运行时行为（解释 payload、改写角色状态）放 `mods/*`
- `customData/*` 适合“用户长期自定义数据”；关闭 mod 时这部分仍会保留
- 不要把重运行时逻辑塞回 `customData`，也不要把静态模板硬编码进 executor

---

## 8.10 提交前最小自检模板

建议在 PR 描述中至少回答：

1. **SSOT 在哪？**（我改了哪个“唯一规则源”）
2. **是否有 UI / i18n / 日志映射同步？**
3. **是否影响事件分发与 handler 注册？**
4. **是否跑过 `npm run type-check`？**
5. **是否覆盖了 8.7 中对应回归项？**
