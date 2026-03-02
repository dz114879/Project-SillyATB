# Built-in Mod：闪避与暴击（mod.dodgeAndCrit）

## 1. 功能概览

`mod.dodgeAndCrit` 为伤害结算注入一条 Attack Outcome Rule：

- 根据 `HIT` 与 `AGI` 差值计算**闪避概率**与**暴击概率**
- 支持设置开关：允许暴击 / 允许闪避
- 支持设置暴击倍率（作用于伤害公式的 `m2`）
- 可选：闪避后阻断同技能后续效果

当前 manifest：

- `id`: `mod.dodgeAndCrit`
- `order`: `50`
- 注册规则 id：`dodgeAndCrit.hit-agi`

---

## 2. 启用方式

在 `src/mods/enabledMods.ts` 中启用：

```ts
{ enabled: true, mod: dodgeAndCritMod, settings: dodgeAndCritSettings }
```

移除后影响：

- 不再进行 HIT/AGI 的闪避/暴击判定
- 设置面板中相关项不再展示
- 伤害会回到默认命中流程（除非你有其它 Attack Outcome mod）

---

## 3. 设置项（category: `mod`）

定义文件：`src/mods/builtInMods/dodgeAndCrit/settings.ts`

- `mod.dodgeAndCrit.allowCritical`（boolean，默认 `true`）
- `mod.dodgeAndCrit.allowEvade`（boolean，默认 `true`）
- `mod.dodgeAndCrit.evadeBlocksFollowingEffects`（boolean，默认 `false`）
- `mod.dodgeAndCrit.criticalDamageMultiplier`（number，默认 `2`，范围 `1~5`）

`evadeBlocksFollowingEffects` 的实际行为：

- 当一个 damage effect 出现 `evaded`，并且该设置为 `true`
- 该 effect 会被标记为失败
- 若该技能后续 effect 依赖“前一个 effect 成功”，可能会被中断

实现位置：`src/engine/events/castSession/effectBridge.ts`

---

## 4. 当前判定规则（重要）

实现文件：`src/mods/builtInMods/dodgeAndCrit/index.ts`

仅在以下条件满足时进入此规则：

1. 当前 effect 必须是 `damage`
2. 不是反伤事件（`isReflected !== true`）
3. 事件目标数必须是 1
4. 技能 `targetType === 'singleEnemy'`

核心计算：

```ts
diff = attacker.HIT + hitRateBonus - target.AGI
criticalChance = diff > 0 ? clamp(diff / 100, 0, 1) : 0
evadeChance = diff < 0 ? clamp(-diff / 100, 0, 1) : 0
```

- `diff > 0`：可触发暴击
- `diff < 0`：可触发闪避
- `forceHit === true`：不会闪避，仅返回 metadata

> 注意：Attack Outcome evaluator 是“按注册顺序，第一条返回非 null 结果即停止”。

---

## 5. 如何自定义这个 mod

### 方案 A：只调参数（推荐先用）

直接通过设置项调整体验：

- 关闭闪避（`allowEvade=false`）做纯暴击系统
- 提高 `criticalDamageMultiplier` 做高爆发玩法
- 打开 `evadeBlocksFollowingEffects` 做“闪避打断连段”玩法

---

### 方案 B：修改内置规则代码

直接编辑 `src/mods/builtInMods/dodgeAndCrit/index.ts`，常见改法：

- 改概率曲线（如 `diff / 120`，或分段函数）
- 支持更多目标类型（如 AOE 也允许暴击）
- 加入标签白名单/黑名单（只对带 `physical` 标签的伤害生效）

---

### 方案 C：不改内置文件，用新 mod 覆盖

新建一个 mod，注册同名 ruleId：`dodgeAndCrit.hit-agi`（默认 `override=true`）。

```ts
context.registerAttackOutcomeRule('dodgeAndCrit.hit-agi', (payload) => {
  // 自定义逻辑
  return null
})
```

建议：将你的 mod `order` 设为大于 `50`，便于理解加载顺序。

---

## 6. 常见排查

- **为什么多目标技能没有暴击/闪避？**
  - 当前规则只处理“单体敌方目标”。
- **为什么反伤不触发暴击/闪避？**
  - 反伤事件被显式跳过。
- **为什么我改了设置没效果？**
  - 确认 `enabledMods.ts` 里该 mod 仍启用。
