# Built-in Mod：动态台词气泡（mod.dialogueBubble）

## 1. 功能概览

`mod.dialogueBubble` 为战斗角色提供动态台词气泡能力，支持以下触发：

- `battleStart`：战斗开始时触发
- `random`：战斗进行中按随机间隔触发
- `onCastStart`：角色开始施法时触发（可按技能规则匹配）
- `onHitTaken`：角色受到命中时触发（可按来袭技能规则匹配）

核心行为约束：

1. **所有时间单位均为 ms**（毫秒）
2. **后触发覆盖先触发**（新台词会覆盖当前显示）
3. **随机调度按 role 独立**（`ally` / `enemy` 各自计时）
4. **非随机触发会阻断随机触发一段冷却时间**
5. **每个触发时机可配置触发概率（0~1）**
6. **同一桶位采用 anti-repeat 选句策略**（避免连续重复同一句）

---

## 2. 启用方式

在 `src/mods/enabledMods.ts` 中启用：

```ts
{ enabled: true, mod: dialogueBubbleMod, settings: dialogueBubbleSettings }
```

当从 `enabledMods` 中移除该 mod 后：

- 设置面板中的相关项会消失
- 已写在 `customData` 的 `dialogueBubble` 配置不会生效
- 运行时会针对已配置角色输出一次警告（帮助排查“配了但没生效”）

---

## 3. 设置项（category: `mod`）

定义文件：`src/mods/builtInMods/dialogueBubble/settings.ts`

- `mod.dialogueBubble.enabled`（boolean，默认 `true`）
- `mod.dialogueBubble.visibleDurationMs`（number，默认 `1800`）
- `mod.dialogueBubble.randomMinIntervalMs`（number，默认 `3200`）
- `mod.dialogueBubble.randomMaxIntervalMs`（number，默认 `6800`）
- `mod.dialogueBubble.randomCooldownAfterNonRandomMs`（number，默认 `2400`）

建议：`randomMinIntervalMs <= randomMaxIntervalMs`。

---

## 4. 角色配置结构

类型定义：`src/domain/battle/types/dialogueBubble.ts`

```ts
interface CharacterDialogueBubbleConfig {
  battleStart?: string[]
  random?: string[]
  onCastStart?: SkillTriggeredLines[]
  onHitTaken?: SkillTriggeredLines[]
  triggerChance?: DialogueTriggerChanceConfig
}

interface DialogueTriggerChanceConfig {
  battleStart?: number
  random?: number
  onCastStart?: number
  onHitTaken?: number
}

type SkillMatchRule =
  | { type: 'specificSkill'; skillId: SkillId }
  | { type: 'skillId'; skillIds: SkillId[] }
  | { type: 'skillTag'; tags: string[]; matchMode?: 'any' | 'all' }

interface SkillTriggeredLines {
  rule: SkillMatchRule
  lines: string[]
}
```

规则说明：

- `onCastStart` / `onHitTaken` 采用 **first-match-wins**（按数组顺序，命中第一条即返回）
- `skillTag.matchMode` 默认 `any`
- `triggerChance` 的取值范围是 `0~1`，未配置时默认 `1`（100%触发）
- 概率判定失败时，本次不会显示台词，也不会消耗台词池中的句子

---

## 5. 示例（可直接参考）

当前仓库已在 `src/customData/allies.ts` 的“冒险者”中加入示例配置，覆盖了：

- `battleStart`
- `random`
- `onCastStart`（`specificSkill` + `skillId` + `skillTag`）
- `onHitTaken`（`specificSkill` + `skillTag`）

简化示例：

```ts
{
  id: 1,
  name: '冒险者',
  // ...其他角色字段
  dialogueBubble: {
    triggerChance: {
      battleStart: 1,
      random: 0.45,
      onCastStart: 0.7,
      onHitTaken: 0.55,
    },
    battleStart: ['状态确认，随时可以出发。'],
    random: ['保持呼吸，别乱节奏。'],
    onCastStart: [
      {
        rule: { type: 'specificSkill', skillId: 'arcane_silence' },
        lines: ['封住你的咏唱！'],
      },
      {
        rule: { type: 'skillTag', tags: ['mod', 'field'], matchMode: 'all' },
        lines: ['领域展开，地形归我。'],
      },
    ],
    onHitTaken: [
      {
        rule: { type: 'skillTag', tags: ['control'], matchMode: 'any' },
        lines: ['想控我？没那么容易。'],
      },
    ],
  },
}
```
