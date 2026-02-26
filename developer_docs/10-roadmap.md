# 10. 当前状态与下一步

> 本文是“当前实现真相 + 下一步计划”的执行文档。  
> **以代码为准**，文档用于帮助快速定位边界、避免误改。

---

## 0) 阅读约定

- ✅ **已落地**：代码已实现并在主流程生效
- 🟡 **已预留/部分落地**：类型或运行时结构存在，但链路未完全打通
- ⏳ **计划中**：明确要做但尚未进入实现
- ⚠️ **兼容层**：仍可用，但已进入收敛/下线规划

---

## 1) 已落地能力（经代码核对）

## 1.1 战斗引擎主链路

- ✅ ATB 三槽循环（行动 / 移动 / 吟唱）
- ✅ 吟唱、打断、后摇、冷却
- ✅ 敌方 AI 自动下达技能指令，复用命令校验（单一校验链）
- ✅ before / after modifier pipeline
- ✅ Hook 总线（观察用途）

## 1.2 命令校验与控制规则（单一真源）

- ✅ 命令校验规则链统一收口
  - `status_forbid_all_skill_cast`
  - `status_forbid_skill_tags`
- ✅ AI 与玩家侧均复用同一验证入口，避免规则漂移

## 1.3 状态系统

- ✅ 持续时间衰减：`tick / action / enemyAction`
- ✅ 叠层 + 时长刷新
- ✅ 周期伤害/治疗：`linear / exponential`
- ✅ 状态免疫：`all / byId / byTags`
- ✅ 触发链：
  - `onHit`（反伤）
  - `onExpire`
  - `onCast.repeatSkill`（按状态触发额外施放）
- ✅ 移动失败控制：`failNextMove`（按层消耗）

## 1.4 事件链与效果链

- ✅ 事件链扩展：`dispelStatus`
- ✅ remove/dispel 均会触发 `onExpire(reason=removed)`
- ✅ 反伤防回环：`isReflected`
- ✅ 技能效果链分离：`SkillEffectApply -> SkillEffectStep`
- ✅ cast session 生命周期：`create / wait / advance / complete / cancel`
- ✅ `effect.id` 结果写回、`resultRefs` 结果引用
- ✅ effect 级 `continueOnFail`
- ✅ 技能库 `effect.id` 唯一性校验
- ✅ 同步内置 effect 扩展：
  - `moveSelf / moveEnemy`（`move` 兼容保留）
  - `adjustActionGauge / adjustMoveGauge`
  - `learnSkill / forgetSkill`
- ✅ `forgetSkill` 命中当前吟唱技能时可立即打断

## 1.5 UI 展示与交互

- ✅ 状态展示支持：
  - `visible` 过滤
  - 层数显示
  - 时长后缀：`T/A/E`（分别对应 `tick/action/enemyAction`）
- ✅ 槽位样式切换：`bar / doubleRing`（`ui.gaugeStyle`）
- ✅ 指令面板结构：顶部距离滑条 + 左侧文件夹 + 右侧技能列表
- ✅ 技能点击即施放（移除二次确认）
- ✅ 双圆环中心按钮：我方可强制展开指令面板，施放后恢复常规显示
- ✅ 手动目标 fallback（精确语义）：
  - 当前“手动**单体**目标选择”未实现时，回退为候选里最小 id，并写系统日志

## 1.6 数据层重构（Registry + customData + AI）

- ✅ customData 主入口（Registry 相关）
  - `customData/allies.ts`
  - `customData/enemies.ts`
  - `customData/skills.ts`
  - `customData/statusEffects.ts`
  - `customData/assets.ts`（资源 manifest 推荐入口）
- ✅ 额外 UI 资源入口（非 registry）：
  - `customData/assetManifest.ts`（`arenaBackgroundImages`）
- ✅ 统一 Registry：
  - `skillRegistry / statusRegistry / characterRegistry`
  - 统一处理 builtin + customData 的 `append/replace` 合并与校验
- ✅ 角色模板 ally/enemy 分型；enemy 模板必须提供 `ai`
- ✅ AI policy 化：
  - `engine/ai/policy.ts`（默认值、设置项 ID、归一化）
  - `engine/ai/config.ts` 保留兼容（deprecated）
- ✅ 运行时约束：至少 1 名 ally + 1 名 enemy
- ✅ UI 主操作对象：当前取 `participants` 中第一个 `role=ally` 角色（按数组顺序，不承诺按 id）

## 1.7 资源导入与回退

- ✅ 资源支持“本地扫描 + 外链覆盖”（manifest）
  - 头像 / 立绘 / 状态图标 / 技能图标 / 场地图标 / 音效
- ✅ 图片加载失败回退策略：
  - 头像：透明占位
  - 立绘：隐藏
  - 状态/技能/场地图标：文字占位

---

## 2) 部分落地 / 已预留但未完全打通

- 🟡 异步效果链能力处于“结构已在、执行未全通”状态：
  - `waitPolicy` 类型与 cast session 字段已存在（含 `accepted/resolved`）
  - 但当前主链路仍以 `resolved` 流程为主，`accepted` 推进、超时调度、投射物 resolved 回收尚未完整接入

---

## 3) 仍在持续建设（下一步）

- ⏳ UI 可定制化增强（更多可替换控件与布局策略）
- ⏳ 双圆环视觉细调（位置 / 命中区 / 透明度 / 响应式）
- ⏳ 更多事件类型
- ⏳ 异步效果链完整化（`accepted` 推进 + timeout + 回收）
- ⏳ 自动化测试体系与参数平衡
- ⏳ 回归用例脚本化（状态 / 驱散 / 反伤 / 移动失败等高风险链路）

---

## 4) 兼容层收敛与下线计划

- ⚠️ `engine/ai/config.ts`（deprecated 兼容导出）
- ⚠️ `data/presets/characters.ts`（历史导出入口）
- ⚠️ `customData/assetManifest.ts`
  - 当前仍是实际定义文件
  - `customData/assets.ts` 为推荐引用入口（re-export）
  - 后续按迁移窗口评估是否下线或内聚

---

## 5) 执行指引

1. **优先走 Registry，不直连旧 common/preset 数据源**。  
2. **不要绕过命令校验链**：玩家与 AI 必须共享验证规则。  
3. 对状态移除/驱散逻辑改动时，必须保留：
   - `onExpire(reason=removed)` 触发
   - 相关 hook 与日志语义
4. 对效果链改动时，必须保证：
   - `effect.id` 唯一
   - `resultsByEffectId/resultRefs` 可追踪
   - `continueOnFail` 语义不破坏
5. 对 UI 主操作对象改动时，先确认是否引入“多 ally 可切换”能力；未引入前保持“首个 ally”约束。  
6. 资源系统改动时，保持“本地扫描 + manifest 覆盖 + 明确回退”三段式行为。  
