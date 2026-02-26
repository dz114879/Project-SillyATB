# 04. Tick 主循环与开场阶段

> 本文以 `src/engine/**` 当前实现为准；若文档与代码不一致，以代码为准。

---

## 4.0 单一真源

- Tick 主循环：`src/engine/runtime/battleStepRunner.ts#runBattleStep`
- 引擎生命周期（start/step/pause/resume）：`src/engine/runtime/engineLifecycleController.ts`
- 开场自动施放入口：`src/engine/runtime/entryAutoCastStartup.ts`
- 开场自动施放目标/距离解算：`src/engine/systems/entryAutoCastSystem.ts`
- 事件队列处理：`src/engine/events/processEventQueue.ts`

---

## 4.1 `battleEngine.step()` 的外层顺序

`step()`（来自 lifecycle controller）在 `phase === 'running'` 时执行：

1. `runBattleStep()`
2. `resolveBattleResult()`（胜负判定）
3. `emitSnapshot()`（推送快照）

即：**主循环只做“推进”，胜负判定和快照在外层统一收口。**

---

## 4.2 每个 Tick 的严格执行顺序（`runBattleStep`）

> 下列顺序为高敏感时序；改动顺序前必须评估连锁影响（状态、事件、AI、动画）。

1. `currentTick += 1`
2. 清理上一帧打断标记：`participant.isInterrupted = false`
3. 场地衰减：`tickFieldState(state)`
   - 仅 `fieldState.durationType === 'tick'` 时衰减 `remaining--`
   - 到 0 清空 `state.fieldState`
   - 若过期，写日志（`topic: 'field.state'`）
4. 周期状态结算：`executePeriodicStatusEffects`
5. 处理周期状态结算结果（日志 + 可能入队 `Defeat`）
   - 周期伤害击杀时入队：`trigger: 'status_periodic'`
6. tick 型状态衰减：`tickStatusEffects`
7. 处理过期状态：`handleExpiredStatuses(expiredTickStatuses, 'tick 衰减')`
   - 记录状态结束日志
   - 执行 `onExpire`（damage/heal）
   - 必要时入队 `Defeat`（`trigger: 'status_on_expire'`）
   - 发射 `onStatusExpired` hook
8. 重算面板：`recomputeParticipantsComputedStats`
9. 冷却/后摇更新：`updateCooldowns`
10. 三槽增长：`updateGauges`
    - 当行动槽从 `< GAUGE_MAX` 跨到 `>= GAUGE_MAX`，且同步后 `chargeState === 'ready'`：
      - ally 发 `onAllyActionGaugeFull`
      - enemy 发 `onEnemyActionGaugeFull`
11. 敌方 AI 自动下达指令：`enqueueAutoEnemyCommands`
12. 刷新 `pendingCommands` 到事件队列：`SkillCastStart`
13. 记录移动前位置快照
14. 自动移动：`updateMovement`
15. 处理移动后的距离变化：
    - 发射 `onDistanceChanged` hook
    - 可能入队脱离打断 `Interrupt`
16. 吟唱完成检查并入队 `SkillEffectApply`（`trigger: 'cast_complete'`）
    - 仅当以下条件同时满足：
      - `chargeState === 'casting'`
      - `castGauge >= GAUGE_MAX`
      - `!isMoving`
      - `currentCommand` 存在
      - 队列中不存在该施法者的 `SkillEffectApply`
      - 施法者没有 `castSessionId`
17. 执行 Mod Tick 系统：`runModTickSystems`
18. 串行处理事件队列：`processBattleEventQueue`
19. 再次重算面板：`recomputeParticipantsComputedStats`
20. 同步动画状态：`syncAnimState`

---

## 4.3 重要的行为细节

### 4.3.1 `SkillEffectApply` 不是“只建会话”

`SkillEffectApply` handler（`events/handlers/skillEffect/applyEvent.ts`）除了创建 cast session，还会：

- 校验施法者/技能/castMode
- 处理 `entryPassive` 在会话繁忙时的 defer
- 处理已有 session 的复用/跳过
- 在无 effect 或特殊条件下直接 finalize
- 按需入队首个 `SkillEffectStep`

因此更准确描述是：**“校验 + 创建/复用会话 + 按需入队 step/延迟/结束”**。

### 4.3.2 本 Tick 内可能多次入队事件

事件可能来自：

- 周期伤害击杀（`Defeat`）
- pending command 刷新（`SkillCastStart`）
- 距离变化触发脱离打断（`Interrupt`）
- 吟唱完成（`SkillEffectApply`）
- Mod Tick 系统
- 事件处理器内部继续入队（如 SkillEffectStep 链）

### 4.3.3 `processBattleEventQueue` 是“drain 到空”

队列按 FIFO 串行处理，并经过：

1. before modifier pipeline（可改/可取消）
2. `beforeEvent` hook
3. handler dispatch
4. after modifier pipeline（可改/可取消）
5. `afterEvent` hook（after 未取消时）

结尾会把 deferred 事件（如移动中的 `SkillCastStart`）追加回队列。

---

## 4.4 start 阶段（tick=0）开场流程

生命周期入口：`engineLifecycleController.start()`

顺序如下：

1. 若已在运行：直接返回
2. 若上局已结束：重置 runtime
3. 设置 `phase='running'`，清理 winner/conclusion，写“战斗开始”日志
4. 调用 `runEntryAutoCastStartup(resolveBattleResult)`
5. 若开场已导致战斗结束（phase 不再 running）：直接 `emitSnapshot` 并返回
6. 调用 `runInitialEnemyDistanceSync()`（初始化敌方距离决策）
7. `scheduler.start()`
8. `emitSnapshot()`

### 4.4.1 `runEntryAutoCastStartup` 实际行为

位置：`src/engine/runtime/entryAutoCastStartup.ts`

- 调用 `enqueueEntryAutoCastEvents`
- 按 `participants` 顺序读取 `entryAutoCastSkillIds`
- 自动解算目标并校验距离
- 成功时入队：
  - `SkillEffectApply`
  - `payload.trigger = 'entry_auto_cast'`
  - `payload.castMode = 'entryPassive'`
- **仅当 `queuedEventCount > 0` 时**：
  - 立即 `processEventQueue()`（让开场效果在 tick=0 生效）
  - 立即 `resolveBattleResult()`（避免开场击败延后到下一 tick）
- 最后同步事件队列快照

---

## 4.5 时序约束（不要轻易破坏）

1. **周期结算先于 tick 衰减**：保证“最后一跳 DOT/HOT”行为稳定。
2. **场地衰减独立于 status 容器**：不通过 `removeStatus/dispelStatus`。
3. **Hook 只观察**：取消/阻断由 modifier pipeline 或 handler 负责。
4. **状态过期逻辑需一致**：
   - tick/action/enemyAction 自然过期走 `handleExpiredStatuses`
   - remove/dispel 路径在 status executor 内复用同样的 `onExpire + onStatusExpired` 语义
5. **避免重复开链**：吟唱完成时同时检查 queued `SkillEffectApply` 与 `castSessionId`。

---

## 4.6 变更清单（改循环前必看）

- 调整 Tick 顺序时：同步更新本文与 `05-event-pipeline.md`。
- 修改 `SkillEffectApply` 职责时：检查开场施放、吟唱完成、瞬发三条入链是否仍一致。
- 引入新 Tick 系统时：明确放在 `runModTickSystems` 前/后的语义差异。
- 变更状态过期/移除逻辑时：确保日志、Defeat 入队、Hook 发射三者一致。
- 修改 start 流程时：确认“开场结算后再启动 scheduler”的性质不被破坏。
