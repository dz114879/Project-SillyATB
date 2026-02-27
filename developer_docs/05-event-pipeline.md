# 05. 事件处理与技能效果流水线（实现对齐版）

> 本文以 `src/engine/**` 的实现为准；若文档与代码不一致，以代码为准。

## 5.1 事件流骨架（全局视图）

典型主链路：

```
Command -> SkillCastStart -> (casting...) -> SkillEffectApply -> SkillEffectStep[0..n]
  -> (DamageApply/HealApply/Interrupt/...) -> Defeat
```

补充：
- `SkillEffectApply` 只会入队**首个** `SkillEffectStep`，后续 step 由 cast session 推进。
- `battleStepRunner` 会在吟唱完成时入队 `SkillEffectApply`。


## 5.2 EventQueue 与 Pipeline 约定

**实现位置**：`src/engine/events/processEventQueue.ts`

### 5.2.1 队列语义
- EventQueue 为 FIFO（`eventQueue.dequeue()`）。
- `deferSkillCastStartEvent` 会将事件记录到本轮 `deferredEvents`，**在队列 drain 结束后**追加到队尾。

### 5.2.2 处理顺序（严格时序）

1. `before` modifier pipeline（可修改 event；可取消）
2. `beforeEvent` hook（只观察）
3. handler dispatch
4. `after` modifier pipeline（可修改 event；**可取消**）
5. `afterEvent` hook（只观察）

注意：
- **Hook 无 veto 能力**；可取消的只有 modifier pipeline/handler。
- `after` pipeline 若 cancelled，**不会触发** `afterEvent` hook。
- `after` pipeline 的 event 只用于 `afterEvent` hook，不会重新进入 handler。
- 默认 modifier pipeline 包含状态事件修饰器（`createStatusEventModifier`）。


## 5.3 SkillCastStart 约定

**实现位置**：`src/engine/events/handlers/skillCastStartHandler.ts`

流程：
1. 事件必须包含 `skillId`，否则直接失败写日志。
2. 获取施法者；若不存在或已退场，直接失败。
3. **仅当施法者移动中 (`caster.isMoving`) 才会 defer**，并在本轮结束后重试。
4. 构造 `Command`（`issuedAtTick/source` 由 `commandBuffer` 解析）。
5. 调用 `validateCommand`（规则链单一真源）。若失败：写日志并返回 `metadata.error`。
6. 通过后：
   - `applySkillCost`
   - `currentCommand = resolvedCommand`
   - `actionGauge = 0`
   - `isInterrupted = false`
   - `castSessionId = null`
   - `emitHook('onCastStart')`
7. 若 `castTimeTick > 0`：
   - `castGauge = 0`
   - `chargeState = 'casting'`
   - 记录日志并结束
8. 否则（瞬发）：
   - 入队 `SkillEffectApply`（payload: `{ trigger: 'instant' }`）

> 当前 **只有“移动中”会 defer**。`invalid_state / range_invalid / cooldown` 等校验失败不会自动重试。


## 5.4 SkillEffectApply / SkillEffectStep / Cast Session

### 5.4.1 SkillEffectApply（入口）

**实现位置**：`src/engine/events/handlers/skillEffect/applyEvent.ts`

职责与行为：
- 解析 `castMode`：`payload.castMode === 'entryPassive' ? 'entryPassive' : 'normal'`。
- `entryPassive` 允许回退到全局技能库（`getSkillById`）。
- `normal` 模式下要求 `currentCommand` 活跃且技能匹配，否则视为取消。
- 若施法者已有 `castSessionId`：
  - `entryPassive` + existing session（active/waiting）→ **重新入队（defer）**
  - 同技能会话 active/waiting → 返回 `resumed`（不重复创建会话）
- 生成 `actionStatusSnapshot`：缓存施法者当前 `durationType === 'action'` 的状态 ID。
- 支持**重复施放**：
  - 触发条件：`statusEffect.triggers?.onCast.type === 'repeatSkill'`
  - 叠层参与累计：`extraCasts * stackCount`
  - `totalStepCount = skill.effects.length * castRepeatCount`
- 创建 cast session（`waitPolicy: 'resolved'`, `castMode` 记录在会话内）。
- 若 `totalStepCount <= 0`：直接 `finalizeCastSession`。
- 否则仅入队首个 `SkillEffectStep(stepIndex=0)`。

### 5.4.2 SkillEffectStep（执行）

**实现位置**：
- `src/engine/events/handlers/skillEffect/stepEvent.ts`
- `src/engine/events/handlers/skillEffect/stepGuards.ts`

Guard 规则：
- payload 必须含 `castSessionId/stepIndex`。
- session 必须存在且状态为 `active`。
- `stepIndex` 必须等于 session 当前 step（否则视为 stale）。
- `stepIndex >= totalStepCount` → finalize 并结束。
- caster 必须可用，否则 cancel session。
- skill 必须可解析（`entryPassive` 可回退到全局技能库）。
- `normal` 必须保持 `currentCommand.skillId` 与 session.skillId 一致，否则 cancel。

执行规则：
- `effectIndex = session.stepIndex % skill.effects.length`（支持 repeatSkill）。
- `resultRefs` 通过 `payloadResolver` 解析；失败则产生 failure result 并结束该 step。
- 通过 `dispatchSkillEffectExecution` 执行 effect：
  - `waiting` → session 标记为 waiting，等待 per-target 回收
  - `resolved` → `completeCurrentStep` 推进
- `continueOnFail`：
  - result.success=false 且 continueOnFail=false → finalize
  - 否则推进下一步

### 5.4.3 Waiting 回写桥接

**实现位置**：`src/engine/events/castSession/effectBridge.ts`

- `queueDamageEffect/queueHealEffect/queueInterruptEffect` 会：
  - `startWaitingEffect()` → session 标记 waiting + 追加 accepted result
  - 入队 `DamageApply/HealApply/Interrupt`，带 `castSessionId/effectId/effectType/continueOnFail`
- `DamageApply/HealApply/Interrupt` 完成后通过 `resolvePendingCastSessionEffectTarget()` 回写 per-target 结果。
- 当所有 waiting target resolved 后，桥接创建 resolved result 并推进 session。

### 5.4.4 Cast 完成逻辑

**实现位置**：`src/engine/events/skillEffects/castFinalize.ts`

- `entryPassive`：仅日志 + `completeCastSession`。**不触发** recovery/cooldown/onCastComplete，不消耗 action/enemyAction 状态。
- `normal`：
  - `applyRecoveryAndCooldown`
  - 消耗 `action` 与 `enemyAction` 类型状态（触发 onExpire + `onStatusExpired` hook）
  - `emitHook('onCastComplete')`
  - 若 `skill.battleOutcomeOnCastComplete === 'escape'` 且 summary.anySuccess → 战斗结局设为 `escape`

### 5.4.5 waitPolicy 现状

`createCastSession` 当前固定使用 `waitPolicy: 'resolved'`。`accepted` 语义留作未来扩展。


## 5.5 内置效果与执行细节

**执行入口**：`src/engine/events/skillEffects/executors/dispatch.ts`

内置/支持效果：
- `damage / heal / interrupt`（waiting）
- `applyStatus / removeStatus / dispelStatus`
- `move / moveSelf / moveEnemy`
- `adjustActionGauge / adjustMoveGauge`
- `learnSkill / forgetSkill`
- `custom`（需 `executorId`）

### 5.5.1 Damage / Heal / Interrupt
- 通过 `queue*Effect` 入队（waiting）。
- payload 会包含：
  - `basePower`
  - `power`（兼容字段）
  - `scalingFormula`
  - `effectiveTags`
  - `hitRateBonus`（仅 damage，用于命中/暴击/闪避判定）
  - `forceHit`（仅 damage，跳过命中/闪避判定）
  - `castSessionId/effectId/effectType/continueOnFail`
- `effectiveTags` 来源优先级：`runtimePayload.tags > effect.tags > skill.tags`。

### 5.5.2 applyStatus
- 调用 `applyStatusEffect`；内置免疫判断：
  - `immunity.all`
  - `immunity.byIds`
  - `immunity.byTags`
- 支持叠层与刷新（日志 + `onStatusApplied` hook）。

### 5.5.3 removeStatus / dispelStatus
- **仅作用于角色的 `statusEffects` 容器**，不影响 `fieldState`。
- 移除后触发 `applyStatusOnExpireTrigger` + `onStatusExpired` hook（reason=`removed`）。
- `dispelStatus` 支持：
  - mode: `all | byId | byTags`
  - `matchMode`（all/any）
  - `maxCount`

### 5.5.4 move / moveSelf / moveEnemy
- 使用 `resolveForcedMovePosition`：
  - 取整 delta（整数增量）
  - 非重叠修正 + 硬上限 clamp（`BATTLE_DISTANCE_HARD_CAP`）
- `moveSelf` 以最近对手为参照，没有对手会失败。
- `moveEnemy` 仅允许敌方目标；`move` 为兼容入口，不限制阵营。
- `move` 结果结构兼容老字段：`data.distance = appliedDelta`。

### 5.5.5 adjustActionGauge / adjustMoveGauge
- 立即修改并 clamp gauge。
- `adjustActionGauge` 会调用 `syncChargeStateAfterActionGaugeChange`，但**仅在 chargeState 为 `charging/ready` 时生效**。

### 5.5.6 learnSkill / forgetSkill
- 技能来源仅允许公共技能库模板（`getSkillById`）。
- 作用于目标 `skillList`。
- `forgetSkill` 若命中当前吟唱技能，会立即触发打断（`interruptCharacterCasting`）。

### 5.5.7 custom effect
- `executorId` 优先级：`runtimePayload.executorId > effect.executorId`。
- 未注册或执行异常会直接 failure，并写日志。


## 5.6 DamageApply / HealApply 多阶段结算

**实现位置**：
- `src/engine/events/handlers/damageApplyHandler.ts`
- `src/engine/events/handlers/healApplyHandler.ts`

### 5.6.1 结算公式
**Damage**（`calcDamageV2`）：
1. `base * m1(公式倍率)`
2. `* m2(施法者 outgoing 状态倍率)`
3. `- DEF * defenseEfficiency`（最小 0）
4. `* m4(目标 incoming 状态倍率)`
5. `round + clamp >= 0`

**Heal**（`calcHealV2`）：
`base * m1 * m2 * m4`，最终 `round + clamp >= 0`。

### 5.6.2 反伤与击败
- 受击后读取 `target.statusEffects[].triggers.onHit.reflectDamage`。
- 反伤通过入队 `DamageApply` 实现，使用 `payload.isReflected` 与 `allowReflectChain` 防止无限链。
- HP 归零时会入队 `Defeat`（若未重复入队）。

### 5.6.3 命中结果（Attack Outcome）

`DamageApply` 在结算前会调用 `context.evaluateAttackOutcome`：

- `evaded=true`：仅该伤害 effect 失败，per-target `success=false`，`error.code='evaded'`
- `critical=true`：在 DEF 扣减前乘入 m2（`outgoingMultiplier`）
- `forceHit=true`：跳过命中/暴击/闪避判定（视为普通命中）

相关 Hook：

- `onAttackMiss`：触发于闪避时
- `onCritical`：触发于暴击时
- `onAttackLanded`：仅命中时触发

若启用 `mod.dodgeAndCrit.evadeBlocksFollowingEffects`，闪避会将当前 damage effect 标记为失败，从而影响后续效果推进。


## 5.7 Handler 注册点

**位置**：`src/engine/events/eventDispatcher.ts#HANDLER_MAP`

当前已注册：
- `SkillCastStart`
- `SkillEffectApply`
- `SkillEffectStep`
- `DamageApply`
- `HealApply`
- `Interrupt`
- `Defeat`

> 新增事件 handler 必须同步注册，否则不会执行。


## 5.8 Cast Session 清理边界

- `Interrupt`：`interruptCharacterCasting` → `cancelCastSessionsByCaster('interrupted')`
- `Defeat`：`defeatHandler` → `cancelCastSessionsByCaster('defeated')`
- `battleStepRunner`：
  - 若角色已存在 `castSessionId`，不会入队 `SkillEffectApply`
  - 若已有排队中的 `SkillEffectApply`，也会跳过
- `castSessionRuntime`：`completed/cancelled` 后会移除会话并清理 `Character.castSessionId`


## 5.9 FieldState API（给自定义效果）

`BattleEventHandlerContext` 提供：
- `getFieldState()`
- `setFieldState(next)` → `{ replaced, previous }`
- `clearFieldState()` → `previous | null`

用于实现“全局场地”类 custom effect，具备覆盖语义与 previous 回传。


## 5.10 AI Agent 变更清单（易错点）

- 新增事件：补全类型 + handler + `HANDLER_MAP` 注册。
- 新增 effect 类型：更新 enum + executor map + resultFactory +（若 waiting）effectBridge。
- 修改 pipeline 行为：同步更新本节 `before/after` 可取消与 hook 行为说明。
- 修改伤害/治疗公式：同步更新 5.6 结算描述。