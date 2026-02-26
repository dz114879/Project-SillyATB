# 01. 项目定位与快速运行

## 项目定位

- 技术栈：**Vue 3 + TypeScript + Pinia + Vite**
- 当前形态：可运行的 ATB 战斗原型
- 代码核心：事件驱动 + 强类型约束 + 逻辑与渲染分离 + 确定性优先

---

## 战斗模型（以代码事实为准）

### 默认参与者与 1v1 的由来
- 引擎默认参与者来源：`createDefaultParticipants()`（`src/engine/battleEngine.ts`）
- 角色模板来源：`Registry` 合并 `builtin` + `customData`（`src/data/registry/characterRegistry.ts`）
- 当前仓库默认配置：
  - `customAllies` 为 **replace** 且只保留 1 名 ally（`src/customData/allies.ts`）
  - `customEnemies` 为 **append** 且为空（`src/customData/enemies.ts`）
  - 因此当前表现为 **1 ally + 1 enemy（1v1）**，但并非引擎限制
- 扩展方式：在 `customData` 中增加模板或调整 merge 模式即可扩展多角色

### UI 使用限制（v1 现状）
- UI 只取 **第一个 ally** 与 **第一个 enemy** 做展示与交互
  - 取值逻辑：`find(role === 'ally'|'enemy')`（`src/app/battle/composables/useBattleParticipants.ts`）
- 其余角色当前不会进入主 UI 交互流

### 位置与距离（范围约定，不是全局硬限制）
- 设计范围：`POSITION_MIN = 0`，`POSITION_MAX = 1000`（`src/domain/battle/constants.ts`）
- 运行时并非所有位移都强制 clamp：
  - 仅 **debug 修改数值** 会 clamp 到 0~1000（`src/engine/runtime/debugStatModifierRuntime.ts`）
  - 强制位移使用 `BATTLE_DISTANCE_HARD_CAP = 1200` 作为距离硬上限（`src/engine/systems/positionSystem.ts`）
- 建议理解为：**0~1000 是设计/显示范围，运行时可超出，但受系统逻辑约束**

### Tick 与时间缩放（timeScale）
- 基础逻辑频率：`LOGIC_TPS = 10`（`src/domain/battle/constants.ts`）
- 实际有效 TPS：
  - `effectiveTPS = max(1, round(LOGIC_TPS * timeScale))`（`src/domain/battle/tickTiming.ts`）
- `timeScale` 会被 clamp 到 `0~1`
- **注意**：`timeScale = 0` 并不会停止逻辑（最低仍为 1 TPS），暂停需走 `pause()` 流程

---

## 核心工程原则（实现层面已体现）

- 事件驱动：事件队列串行处理（`src/engine/eventQueue.ts`）
- 强类型约束：`tsconfig.json` 中 `strict: true`
- 逻辑与渲染分离：引擎普通对象 + UI 快照（`src/store/runtimeBridge.ts`）
- 确定性优先：同输入同结果（战斗逻辑不依赖 UI 状态）

---

## 快速运行

环境要求：

- Node.js：`^20.19.0 || >=22.12.0`
- npm：建议使用与 Node 版本匹配的较新版本

```bash
npm install
npm run dev
```

可用脚本：

```bash
npm run dev         # 本地开发
npm run type-check  # 仅类型检查
npm run build       # 类型检查 + 构建
npm run preview     # 预览构建产物
```

建议 AI 在修改后至少执行：

```bash
npm run type-check
```
