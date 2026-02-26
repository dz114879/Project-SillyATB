# 03. 核心数据结构

> 结构说明：**字段=代码事实**，以 `src/domain/battle/types/*` 与 `src/domain/battle/enums.ts` 为唯一真相。
> 如有冲突，以代码为准；本文只描述当前实现。

**定义文件：**

- `src/domain/battle/enums.ts`
- `src/domain/battle/types.ts`（兼容导出层）
- `src/domain/battle/types/*`（真实定义，按领域拆分）

---

## 3.0 类型分层与导入

- `@/domain/battle/types` 仍可直接导入（`types.ts` re-export）。
- 拆分文件职责：
  - `base.ts`：ID、Locale/Theme、通用别名
  - `character.ts`：角色实体与属性结构
  - `skill.ts`：技能、效果、指令类型
  - `status.ts`：状态、叠层、免疫、触发器、修饰器
  - `event.ts`：事件与日志类型
  - `runtime.ts`：BattleState / Snapshot / FieldState / UIState / Debug payload/result
  - `ai.ts`：敌方 AI 配置类型（simple/complex/condition/rule）

### 3.0.1 `base.ts`（通用别名）

- **ID 类型**
  - `CharacterId = number`
  - `SkillId = string`
  - `StatusEffectId = string`
  - `FieldStateId = string`
  - `BattleEventId = string`
- **战场相关**
  - `FieldDurationType = 'tick' | 'infinite'`
- **UI/设置相关**
  - `BattleLocaleCode = 'zh-CN' | 'en-US'`
  - `BattleThemeCode = 'default' | 'dark'`
  - `CommandPanelVisibilityMode = 'always' | 'ready'`
  - `AutoSlowMotionMode = 'off' | 'untilCast' | 'untilCastOrTimeout'`
  - `SoundEffectKey = 'castStart' | 'hit' | 'fullCharge'`
- **数值键**
  - `CharacterBaseStatKey = 'maxHP' | 'maxMP' | 'SPD' | 'ATK' | 'DEF' | 'AGI' | 'HIT' | 'reach' | 'moveSpeed' | 'defenseEfficiency'`
  - `NumericStatKey = CharacterBaseStatKey | 'HP' | 'MP'`
- **标签/状态通用**
  - `TagMatchMode = 'any' | 'all'`
  - `StatusDurationModel = 'shared' | 'perStack'`
  - `StatusExpireReason = 'tick' | 'action' | 'enemyAction' | 'removed'`

### 3.0.2 `enums.ts`（枚举常量）

- `BattlePhase = 'idle' | 'running' | 'ended'`
- `CombatRole = 'ally' | 'enemy'`
- `ChargeState = 'charging' | 'ready' | 'casting' | 'executing'`
- `AnimState = 'stand' | 'run' | 'attack' | 'cast' | 'hit' | 'recover' | 'die' | 'win'`
- `DurationType = 'tick' | 'action' | 'enemyAction'`
- `CommandSource = 'player' | 'ai'`
- `SkillTargetType = 'none' | 'self' | 'singleEnemy' | 'singleAlly' | 'allEnemies' | 'allAllies'`
- `SkillEffectType`：
  - `damage | heal | applyStatus | removeStatus | dispelStatus | interrupt | move | moveSelf | moveEnemy | adjustActionGauge | adjustMoveGauge | learnSkill | forgetSkill | custom`
- `EffectDeliveryType = 'instant' | 'projectile'`
- `MoveActionType = 'walk' | 'dash' | 'teleport' | 'knockback'`
- `HookTiming = 'before' | 'after'`
- `ModifierOperation = 'add' | 'mul' | 'set'`
- `BattleEventType`：
  - `SkillCastStart | SkillEffectApply | SkillEffectStep | DamageApply | HealApply | MoveStart | MoveStep | MoveEnd | Interrupt | Defeat | ProjectileSpawn | ProjectileHit | ActionGaugeFull`

---

## 3.1 Character（运行时核心实体）

`Character` 同时承载 **基础配置 + 运行时状态**。

### 3.1.1 运行时 `Character`

- **身份/资源**：
  - `id / name / role / assets`
  - `flavorDescription?: string`
- **数值**：
  - `baseStats: CharacterBaseStats`
  - `computedStats: CharacterComputedStats`
  - `HP / MP`
  - `computedStats.defenseEfficiency` 为减伤系数（**无全局默认值**，通常在模板中提供，内置模板常用 `0.5`）
- **ATB/移动/吟唱**：
  - `actionGauge / moveGauge / castGauge`
  - `moveGaugeReadySinceTick: number | null`
- **状态机与动画**：
  - `chargeState: charging | ready | casting | executing`
  - `animState: AnimState`
- **空间相关**：
  - `size / position / targetRange / isMoving`
- **战斗标记**：
  - `isDefeated / isInterrupted / isInvincible`
- **技能相关**：
  - `skillList: Skill[]`
  - `entryAutoCastSkillIds: SkillId[]`
  - `currentCommand: Command | null`
  - `cooldownMap: Record<SkillId, number>`
  - `recoveryRemainingTick: number`
- **施法会话**：
  - `castSessionId: string | null`
- **状态容器**：
  - `statusEffects: StatusEffect[]`
- **AI 配置**：
  - `ai: EnemyCastAiConfig | null`（敌方角色持有；友方为 `null`）

### 3.1.2 模板层

- `CharacterTemplateBase`
  - `assets` 可缺省（自动补全头像/立绘）
  - `entryAutoCastSkillIds?` 可选
- `AllyCharacterTemplate`
- `EnemyCharacterTemplate`
  - `ai: EnemyCastAiConfig | EnemyCastAiConfigOverride`（允许部分覆盖）

### 3.1.3 默认参与者

`createDefaultParticipants`（`src/data/registry/characterRegistry.ts`）

- 合并 `builtin + customData`
- 校验规则：
  - 至少 1 名 ally + 1 名 enemy
  - 角色 ID / 技能 ID 唯一
  - 技能必须存在于技能库

---

## 3.2 Skill

`Skill` 是统一行动模型（普攻/法术/Buff 都是技能）。

### 3.2.1 核心字段

- 标识/展示：`id / name / description? / iconId?`
- 标签与优先级：`tags / priority?`
- 范围与目标：`minRange / maxRange / targetType`
- 资源/节奏：`cost / castTimeTick / recoveryTick / cooldownTick`
- 行为：`canMoveWhileCast`
- 效果列表：`effects: SkillEffect[]`
- 结局触发：`battleOutcomeOnCastComplete?: 'escape'`
  - `escape` 会在 `castFinalize` 中触发战斗结局（前提：本次施法有成功结算）

### 3.2.2 资源消耗

`SkillResourceCost`：`{ hp?: number; mp?: number }`

---

## 3.3 SkillEffect（关键扩展）

### 3.3.1 Effect 类型

`SkillEffect.type` 当前支持：

- `damage`
- `heal`
- `applyStatus`
- `removeStatus`
- `dispelStatus`
- `interrupt`
- `move`（兼容保留）
- `moveSelf`
- `moveEnemy`
- `adjustActionGauge`
- `adjustMoveGauge`
- `learnSkill`
- `forgetSkill`
- `custom`

### 3.3.2 字段一览（按代码）

- **标识/事件**
  - `id: string`（**同一技能内必须唯一**，`validateSkillLibrary` 校验）
  - `type: SkillEffectType`
  - `eventType: BattleEventType`（数据层必填；当前引擎主要依赖 `type` 分发）
  - `delivery?: 'instant' | 'projectile'`（当前为数据/特效字段）
- **数值相关**
  - `power?: number`（兼容字段）
  - `basePower?: number`（伤害/治疗阶段模型基础值）
  - `scalingFormula?: string`（倍率公式）
  - `hitRateBonus?: number`
- **目标/行为**
  - `statusEffectId?: StatusEffectId`
  - `moveAction?: { type: MoveActionType; distance: number }`
  - `distanceDelta?: number`
  - `delta?: number`
  - `skillId?: SkillId`
- **标签与扩展**
  - `tags?: string[]`
  - `payload?: Record<string, unknown>`（默认运行时 payload）
  - `executorId?: string`（仅 `custom` 使用）
- **控制**
  - `continueOnFail?: boolean`
  - `waitPolicy?: 'accepted' | 'resolved'`（保留字段；当前执行链仍按 `resolved` 推进）
  - `resultRefs?: Record<string, { effectId: string; path?: string }>`

### 3.3.3 运行时 payload 解析与覆盖规则

实际执行时会生成 `runtimePayload`：

1. 起点为 `effect.payload`（浅拷贝）
2. 若存在 `resultRefs`，则将前序 effect 结果注入到 payload（路径支持 `a.b.0.c`）
3. 若 `resultRefs` 解析失败，该 step 直接失败

**字段覆盖顺序（引擎实际使用）：**

- `distanceDelta`: `runtimePayload.distanceDelta` → `effect.distanceDelta` → `effect.moveAction.distance` → `0`
- `delta`: `runtimePayload.delta` → `effect.delta` → `effect.power` → `0`
- `tags`: `runtimePayload.tags` → `effect.tags` → `skill.tags`
- `scalingFormula`: `runtimePayload.scalingFormula` → `effect.scalingFormula`
- `skillId`: `runtimePayload.skillId` → `effect.skillId`
- `executorId`: `runtimePayload.executorId` → `effect.executorId`
- `basePower`: `runtimePayload.basePower` → `effect.basePower` → `effect.power` → `0`
- `power`: `runtimePayload.power` → `effect.power` → `effect.basePower` → `basePower`

**公式能力：**

- 支持 `+ - * / ^` 与括号、单目正负号
- 变量白名单：`caster.xxx / target.xxx`
- 变量解析顺序：`HP/MP` → `computedStats`
- 公式报错时倍率回退为 `1`（并标记 `formulaFallback`）

### 3.3.4 执行语义（当前实现）

- **moveSelf / moveEnemy / move**
  - `distanceDelta` 会做 `Math.trunc`
  - 位移会 clamp 到最大距离（`BATTLE_DISTANCE_HARD_CAP`）
  - 会强制保持双方不重叠（必要时退让到最近合法点）
  - 结果返回 `requestedDelta / appliedDelta / from / to`
  - `moveSelf` 以最近对手为参照；`moveEnemy` 只允许敌方；`move` 允许同阵营但仍禁止“目标=自身”
- **adjustActionGauge**
  - 立即变更并 `clampGauge`
  - 若 `chargeState` 处于 `charging/ready`，会同步切换（`charging <-> ready`）
- **adjustMoveGauge**
  - 立即变更并 `clampGauge`
- **learnSkill**
  - 仅允许从公共技能库学习（`getSkillById`）
  - 已学会同技能会失败（不重复添加）
- **forgetSkill**
  - 目标未持有该技能时失败
  - 若目标正在吟唱该技能，会触发中断并取消施法会话
- **interrupt**
  - 仅在目标处于 `casting` 时成功
  - 成功会重置吟唱、取消会话、标记 `isInterrupted = true`
- **custom**
  - 通过 `executorId` 调用自定义执行器（必须注册）
  - `validateSkillLibrary` 会校验 `executorId` 非空

### 3.3.5 `dispelStatus` 配置

`SkillDispelConfig`：

- `mode: 'all' | 'byId' | 'byTags'`
- `statusEffectIds?: StatusEffectId[]`
- `tags?: string[]`
- `matchMode?: 'any' | 'all'`
- `maxCount?: number`

---

## 3.4 StatusEffect + 修饰器（已扩展）

### 3.4.1 基础字段

- `id / name / flavorDescription? / detailDescription?`
- `durationType / duration / sourceCharacterId / tags`
- `statModifiers / eventModifiers / directEffectModifiers`
- `visible: boolean`

### 3.4.2 StatModifierDescriptor（常驻属性修正）

```
{ stat: NumericStatKey; op: 'add' | 'mul' | 'set'; value: number }
```

- 仅用于 `computedStats` 重算

### 3.4.3 EventModifierDescriptor（事件管线修正）

```
{ stat: NumericStatKey; op: 'add' | 'mul' | 'set'; value: number; timing?: 'before' | 'after'; eventTypes?: BattleEventType[]; tags?: string[] }
```

- `timing` 默认 `before`
- `eventTypes` **必须存在且非空**
- `tags` 为“任意匹配”（无 matchMode 字段）
- 当前仅对 `DamageApply / HealApply` 有实质修改逻辑（其他 eventTypes 仍会被筛选，但不改 payload）

### 3.4.4 directEffectModifiers（显式阶段倍率）

```
{ affect: 'damage' | 'heal'; appliesTo: 'outgoing' | 'incoming'; multiplier: number; tags?: string[]; matchMode?: 'any' | 'all' }
```

- 作用在伤害/治疗的 **第二段(outgoing)** 与 **第四段(incoming)**
- `matchMode` 默认 `any`
- 叠层按 stacks 次数 **累乘**

### 3.4.5 叠层

- `stacking.maxStacks`
- `stacking.durationModel?: 'shared' | 'perStack'`（当前仅 `shared` 实际生效）
- `stacks?: number`
- `stackDurations?: number[]`（预留）

> 刷新/叠层时，`duration` 取 `max(existing, incoming)`，并保留 `periodicTickCounter`。

### 3.4.6 周期

- `periodic.intervalTick`
- `periodic.effect: 'damage' | 'heal'`
- `periodic.baseValue`
- `periodic.curve?: { type: 'linear' | 'exponential'; from; to; exponent? }`

运行时字段：

- `periodicTickCounter?: number`
- `initialDuration?: number`

> 约定：叠层/刷新时 **不重置** `periodicTickCounter`，用于稳定周期触发时机。

### 3.4.7 控制

- `control.forbidAllSkillCast?: boolean`
- `control.forbidSkillTags?: StatusTagMatchRule`
- `control.failNextMove?: boolean`

### 3.4.8 免疫

- `immunity.all?: boolean`
- `immunity.byTags?: StatusTagMatchRule`
- `immunity.byIds?: StatusEffectId[]`

### 3.4.9 触发器

- `triggers.onHit?: { type: 'reflectDamage'; ratio; flat?; allowReflectChain? }`
- `triggers.onExpire?: { type: 'damage' | 'heal'; value; onlyReasons? }`
- `triggers.onCast?: { type: 'repeatSkill'; extraCasts: number; onlySkillTags?: StatusTagMatchRule }`
  - `extraCasts` 会按 **叠层数** 叠加
  - 触发点在 `SkillEffectApply` 阶段

---

## 3.5 标签匹配规则（Tag Match）

定义：`src/domain/battle/tagMatch.ts`

- `matchTagsByRule(sourceTags, rule)`
- `rule.matchMode: 'any' | 'all'`
- `rule.tags` 为空会返回 `false`

用途：

- 禁施法标签匹配（`StatusControlConfig`）
- 状态免疫标签匹配（`StatusImmunityConfig`）
- 驱散标签匹配（`SkillDispelConfig`）
- onCast 触发标签匹配（`repeatSkill`）

---

## 3.6 Command

`Command` 是“将要执行的技能指令”：

- `casterId / skillId / targetIds`
- `issuedAtTick`
- `source: 'player' | 'ai'`

---

## 3.7 BattleEvent / BattleLog

### 3.7.1 BattleEvent

```
{ id; type; tick; actorId; targetIds; skillId?; payload? }
```

- 关键事件：`SkillEffectStep`（链式施法步骤）

### 3.7.2 BattleLog

- `BattleLogEntry`: `tick / message / type? / eventId? / level? / topic? / relatedStatusVisible?`

---

## 3.8 BattleState / Snapshot / FieldState / UIState

### 3.8.1 BattleState（引擎内部可变状态）

- `phase / currentTick / timeScale`
- `participants / fieldState / eventQueue / pendingCommands / battleLog`
- `winnerId / battleConclusion / battleConclusionActorId`

### 3.8.2 BattleRuntimeSnapshot（供 UI 消费）

- 与 `BattleState` 基本一致
- **不含** `pendingCommands`
- **包含** `eventQueue / battleLog / fieldState`

### 3.8.3 FieldState（全局唯一场地状态）

- `id / name / iconId / durationType / remaining`
- `sourceCharacterId / sourceSkillId?`
- `tags? / flavorDescription? / detailDescription?`
- `FieldDurationType = 'tick' | 'infinite'`

### 3.8.4 BattleUiState

- `selectedSkillId / selectedTargetId`
- `localeCode / themeCode`
- `isSlowMotionEnabled`
- `commandPanelVisibilityMode`
- `autoSlowMotionMode / autoSlowMotionMaxDurationTick`

---

## 3.9 SkillEffectResult（Phase 1）

统一分为两层：

- `accepted`：已受理（等待异步结果时使用）
- `resolved`：已完成（最终 per-target 结算）

### 3.9.1 共同字段

- `stage: 'accepted' | 'resolved'`
- `effectId: string`
- `type: SkillEffectType`
- `success: boolean`
- `error?: { code; detail }`

### 3.9.2 `resolved` 结构

所有 `resolved` 结果统一包含：

- `data.perTarget: SkillEffectPerTargetResult[]`
- `data.summary: { allSuccess / anySuccess / successCount / failCount / totalAmount }`

**perTarget data 结构一览：**

- `damage`: `{ damage }`
- `heal`: `{ heal }`
- `applyStatus`: `{ statusEffectId; statusName; refreshed; stacked; stackCount }`
- `removeStatus`: `{ removedStatusEffectId; removedStatusName }`
- `dispelStatus`: `{ removedCount; removedStatusEffectIds; removedStatusNames }`
- `interrupt`: `{ interrupted }`
- `move`: `{ distance }`
- `moveSelf | moveEnemy`: `{ requestedDelta; appliedDelta; from; to }`
- `adjustActionGauge`: `{ requestedDelta; appliedDelta; beforeGauge; afterGauge; beforeChargeState; afterChargeState }`
- `adjustMoveGauge`: `{ requestedDelta; appliedDelta; beforeGauge; afterGauge }`
- `learnSkill`: `{ skillId; skillName }`
- `forgetSkill`: `{ skillId; skillName; interrupted }`
- `custom`: `{ ... }`（自定义返回结构）

### 3.9.3 SkillCastAggregateResult

聚合一次施法链结果：

- `castSessionId / casterId / skillId`
- `summary`
- `resultsByEffectId`
- `orderedResults`

---

## 3.10 CastSessionRuntimeRecord（链式施法会话）

承载一次施法链过程：

- **标识/目标**：`id / casterId / skillId / targetIds`
- **链进度**：`stepIndex / totalStepCount`
- **会话状态**：`status: active | waiting | completed | cancelled`
- **等待态**：`waitingEffectId / waitingTargetIds / waitingResolvedTargetIds`
- **执行策略**：`waitPolicy: 'accepted' | 'resolved'`（当前创建时固定为 `resolved`）
- **状态快照**：`actionStatusSnapshot`（用于施法完成时消耗 `action` 类状态）
- **施放模式**：`castMode: normal | entryPassive`
- **结果容器**：`resultsByEffectId / orderedResults`
- **生命周期**：`createdAtTick / updatedAtTick`

约束：

- 同一施法者同一时刻仅允许一个活跃会话
- 会话完成/取消后会清理 `Character.castSessionId`
