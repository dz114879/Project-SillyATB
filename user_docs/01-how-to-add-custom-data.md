# 01 如何在 customData 中添加角色/技能/状态效果

> 适用人群：只想通过“改数据”添加新角色、技能、状态效果的用户。  
> **不需要懂 TypeScript/JSON**，照模板填字段即可。  
> 如果你要添加图片/音效，请看 `user_docs/02-how-to-add-picture-or-sound.md`。

---

## 0. TL;DR

1. **状态**：`src/customData/statusEffects.ts`
2. **场地效果（可选）**：`src/customData/fieldEffects.ts`
3. **技能**：`src/customData/skills.ts`（技能里会引用状态/自定义逻辑）
4. **角色**：`src/customData/allies.ts` / `src/customData/enemies.ts`（角色里会引用技能）
5. 确保 **ID 不重复**，敌人必须带 **AI 配置**。

---

## 1. 你需要改哪些文件

```
src/customData/
├─ allies.ts        # 我方角色
├─ enemies.ts       # 敌方角色（必须有 AI）
├─ fieldEffects.ts  # 场地效果（可选）
├─ skills.ts        # 技能库
├─ statusEffects.ts # 状态效果库
└─ types.ts         # CustomDataBlock 类型（不用改）
```

> **只改 `customData` 目录**。  
> 不要改 `src/data/**`（那是内置模板）。

---

## 2. customData 的合并规则

每个 customData 文件都有一个结构：

```ts
export const customSkills = {
  mode: 'append', // 或 'replace'
  items: [
    // 你的数据放这里
  ],
}
```

### 2.1 `mode` 的含义

- **`append`**：在内置数据后面追加。
- **`replace`**：完全替换内置数据。

### 2.2 `append` 时的注意事项

- **ID 不能和内置数据重复**。
  - 例如内置角色 ID 是 `1`、`2`，你用 append 就不能再用这两个。
- 内置技能/状态的 ID 可以在这里查：
  - `src/data/skills/commonSkills.ts`
  - `src/data/statusEffects/commonStatusEffects.ts`

### 2.3 `replace` 时的注意事项

- 你必须自己提供 **完整可运行的数据**。
- 如果 `skills.ts` / `statusEffects.ts` 设为 `replace`，内置技能/状态会被清空；角色/技能引用必须全部由你自己提供。
- **至少 1 个 ally + 1 个 enemy**，否则会报错。

### 2.4 Mod 追加数据（可选）

如果你通过 Mod 追加技能/状态效果/场地效果，也可以在 Mod 中填写 `data`（**只能 append**）：

```ts
const mod: AtbMod = {
  manifest: { /* ... */ },
  data: {
    skills: { mode: 'append', items: [/* Skill[] */] },
    statusEffects: { mode: 'append', items: [/* StatusEffect[] */] },
    fieldEffects: { mode: 'append', items: [/* FieldEffectDefinition[] */] },
  },
  setup() {},
}
```

注意事项：

- 只支持追加技能/状态/场地效果，角色仍需 `customData/allies.ts` 与 `customData/enemies.ts`。
- Mod 数据会在引擎启动前注入，角色模板校验时会看到这些技能/状态（场地效果同样会被注册）。
- 如果角色引用了 Mod 技能但 Mod 被关闭，该技能会被忽略并在控制台警告；若角色最终技能列表为空则仍会报错。

---

## 3. 编辑顺序与基础写法规则

### 3.1 推荐编辑顺序

> **状态 → 技能 → 角色**

因为角色依赖技能，技能依赖状态。

### 3.2 写法规则（不懂 TS/JSON 也能用）

- 文件是 `.ts`，但你只改 `items: [...]` 里的内容。
- **不要删 `import` 和 `export const ...`**。
- **字符串必须加英文双引号**：`"技能名称"`
- **数组用 `[]`**，对象用 `{}`
- 英文逗号 `,`、冒号 `:`，不要用中文标点。

---

## 4. 添加状态效果（statusEffects.ts）

### 4.1 最小可用模板

复制下面模板，改 id / name / 数值即可：

```ts
const MY_POWER_UP: StatusEffect = {
  id: 'my_power_up',
  name: '力量提升',
  durationType: 'tick',
  duration: 6,
  sourceCharacterId: 0,
  tags: ['buff'],
  statModifiers: [
    { stat: 'ATK', op: 'add', value: 30 },
  ],
  eventModifiers: [],
  visible: true,
}
```

然后把它放进 `items`：

```ts
export const customStatusEffects = {
  mode: 'append',
  items: [
    MY_POWER_UP,
  ],
}
```

### 4.2 字段说明（常用）

| 字段 | 说明 | 示例 |
|---|---|---|
| `id` | 唯一 ID（字符串） | `"my_power_up"` |
| `name` | UI 显示名 | `"力量提升"` |
| `durationType` | 持续方式 | `"tick"` / `"action"` / `"enemyAction"` |
| `duration` | 持续数值 | `6` |
| `sourceCharacterId` | 建议固定填 `0` | `0` |
| `tags` | 标签数组 | `['buff']` |
| `statModifiers` | 常驻属性加成 | `[{ stat:'ATK', op:'add', value:30 }]` |
| `eventModifiers` | 事件修饰（不会用就空数组） | `[]` |
| `visible` | 是否在 UI 显示 | `true / false` |

> ✅ 不懂高级功能就保持 `eventModifiers: []`。

### 4.3 常用高级功能（可选）

#### ① 叠层（可叠加）

```ts
stacking: {
  maxStacks: 3,
  durationModel: 'shared',
}
```

#### ② 周期伤害/治疗

```ts
periodic: {
  intervalTick: 2,
  effect: 'heal',
  baseValue: 25,
}
```

#### ③ 禁止施法（控制）

```ts
control: {
  forbidAllSkillCast: true,
}
```

#### ④ 状态免疫

```ts
immunity: {
  byTags: { tags: ['debuff'], matchMode: 'any' },
}
```

#### ⑤ 到期触发伤害

```ts
triggers: {
  onExpire: { type: 'damage', value: 200 },
}
```

---

## 5. 添加技能（skills.ts）

### 5.1 最小伤害技能模板

```ts
const MY_FIREBALL: Skill = {
  id: 'my_fireball',
  name: '火球术',
  description: '造成中等火焰伤害。',
  tags: ['magic', 'fire'],
  minRange: 80,
  maxRange: 600,
  cooldownTick: 5,
  castTimeTick: 2,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: { mp: 20 },
  effects: [
    {
      id: 'my_fireball_damage',
      type: 'damage',
      eventType: 'DamageApply',
      basePower: 150,
      scalingFormula: '1 + caster.ATK / 200',
      tags: ['fire', 'magic'],
    },
  ],
}
```

#### 5.1.1 命中修正（可选）

若需要影响命中/暴击/闪避判定，可在伤害 effect 上加以下字段：

```ts
{
  id: 'my_fireball_damage',
  type: 'damage',
  eventType: 'DamageApply',
  basePower: 150,
  hitRateBonus: 15, // 命中修正（正数提高命中/暴击，负数提高闪避）
  payload: {
    forceHit: true, // 跳过命中判定（必中特性，不触发暴击/闪避）
  },
}
```

> `forceHit` 只对伤害生效；若未启用相关 Mod，该字段不会产生额外效果。

### 5.2 施加状态技能模板

```ts
const MY_SHIELD: Skill = {
  id: 'my_shield',
  name: '护盾',
  tags: ['buff'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 6,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'self',
  cost: { mp: 15 },
  effects: [
    {
      id: 'my_shield_apply',
      type: 'applyStatus',
      eventType: 'SkillEffectApply',
      statusEffectId: 'my_power_up',
    },
  ],
}
```

然后把技能放进 `items`：

```ts
export const customSkills = {
  mode: 'append',
  items: [
    MY_FIREBALL,
    MY_SHIELD,
  ],
}
```

### 5.3 技能字段说明（核心）

| 字段 | 说明 |
|---|---|
| `id` | 唯一 ID（字符串） |
| `name` / `description` | 名称与描述 |
| `tags` | 标签数组（可用于 AI、驱散、分组） |
| `minRange` / `maxRange` | 施法距离 |
| `cooldownTick` | 冷却（tick） |
| `castTimeTick` | 吟唱时间（tick） |
| `recoveryTick` | 释放后硬直（tick） |
| `canMoveWhileCast` | 吟唱中能否移动 |
| `targetType` | 目标类型 |
| `cost` | 资源消耗（至少要有 `{ mp: 0 }`） |
| `effects` | 效果数组（最重要） |

### 5.4 `targetType` 可选值

```
none | self | singleEnemy | singleAlly | allEnemies | allAllies
```

### 5.5 常见 `effect.type` 对照表

| effect.type | 推荐 eventType | 额外必填字段 |
|---|---|---|
| `damage` | `DamageApply` | `basePower` 或 `power` |
| `heal` | `HealApply` | `basePower` 或 `power` |
| `applyStatus` | `SkillEffectApply` | `statusEffectId` |
| `removeStatus` | `SkillEffectApply` | `statusEffectId` |
| `dispelStatus` | `SkillEffectApply` | `dispel` 配置 |
| `interrupt` | `Interrupt` | 无 |
| `adjustActionGauge` | `SkillEffectApply` | `delta` |
| `adjustMoveGauge` | `SkillEffectApply` | `delta` |
| `moveSelf` / `moveEnemy` | `SkillEffectApply` | `distanceDelta` 或 `moveAction` |
| `learnSkill` / `forgetSkill` | `SkillEffectApply` | `skillId` |

> **不要使用 `type: 'custom'`**，除非你已经写了 Mod 执行器（会报错）。

### 5.6 技能常见坑（必看）

- 同一个技能里 `effects[].id` **不能重复**（复制模板时最容易忘改）。
- 如果不做 Mod，建议删掉 `customSkills.ts` 里自带的 demo `type: 'custom'` 技能，并同步删除角色技能引用。

---

## 6. 添加角色（allies.ts / enemies.ts）

### 6.1 角色模板（基础字段）

```ts
const MY_HERO: AllyCharacterTemplate = {
  id: 101,
  name: '新英雄',
  role: 'ally',
  position: 200,
  size: 40,
  flavorDescription: '一位新的伙伴。',
  targetRange: 120,
  baseStats: {
    maxHP: 1000,
    maxMP: 300,
    SPD: 70,
    ATK: 120,
    DEF: 90,
    AGI: 80,
    HIT: 95,
    reach: 60,
    moveSpeed: 100,
    defenseEfficiency: 0.5,
  },
  skillIds: ['my_fireball', 'my_shield'],
}
```

> `id` 是数字，**append 模式下不要用 1、2**（内置已占用）。

### 6.2 角色字段说明（从 id 到 skillIds）

| 字段 | 说明 | 示例 |
|---|---|---|
| `id` | 角色唯一数字 ID | `101` |
| `name` | UI 显示名称 | `"新英雄"` |
| `role` | 阵营，只能是 `ally` / `enemy` | `"ally"` |
| `position` | 初始站位（推荐 0~1000） | `200` |
| `size` | 角色占位大小（影响距离/碰撞） | `40` |
| `flavorDescription` | 角色描述（可选，可换行 `\\n`） | `"一位新的伙伴。"` |
| `targetRange` | 默认目标距离/滑条初始值 | `120` |
| `baseStats` | 基础属性对象 | 见下表 |
| `skillIds` | 技能 ID 列表（必须存在且不重复） | `['my_fireball']` |

#### baseStats 字段说明

| 字段 | 说明 | 示例 |
|---|---|---|
| `maxHP` | 最大生命值 | `1200` |
| `maxMP` | 最大法力值 | `260` |
| `SPD` | 行动槽速度 | `70` |
| `ATK` | 攻击 | `120` |
| `DEF` | 防御 | `95` |
| `AGI` | 敏捷 | `85` |
| `HIT` | 命中 | `95` |
| `reach` | 近战攻击距离 | `60` |
| `moveSpeed` | 移动速度 | `100` |
| `defenseEfficiency` | 伤害减免系数（常用 `0.5`） | `0.5` |

**可选字段：**
- `entryAutoCastSkillIds`：进入战斗自动施放的技能列表。
- `assets`：指定头像/立绘（不写会按角色 id 自动尝试匹配资源；详见图片/音效文档）。

### 6.3 敌方 AI 配置（ai 字段，单独说明）

> 只有 enemy 需要 `ai`。  
> `ai` 可以只写你关心的部分，没写的字段会用默认值。

#### 6.3.1 simple 模式（轮询 + 技能池）

```ts
ai: {
  mode: 'simple',
  simple: {
    basicSkillTags: ['basic'],
    cycle: [
      { type: 'fixedSkill', skillId: 'basic_slash' },
      { type: 'skillIdPool', skillIds: ['my_fireball', 'my_shield'] },
      { type: 'tagPool', tags: ['buff'], matchMode: 'any' },
    ],
  },
},
```

- `basicSkillTags`：兜底技能标签（当前循环步没有可用技能时会从这里挑）。
  - 如果你没有 `basic` 标签技能，把它改成自己的标签，或设为空数组。
- `cycle`：循环步骤列表，会按顺序轮询。
  - `fixedSkill`：固定尝试释放该技能。
  - `skillIdPool`：从列表里找可用技能，**随机挑一个**。
  - `tagPool`：从符合标签的技能里，**随机挑一个**（`matchMode` 支持 `any`/`all`）。
- 如果当前步和兜底都找不到可用技能，AI 会待命。

#### 6.3.2 complex 模式（优先级规则）

```ts
ai: {
  mode: 'complex',
  complex: {
    basePriority: 10,
    recalcIntervalTick: 3,
    rules: [
      {
        type: 'set',
        selector: { skillIds: ['my_fireball'] },
        when: { type: 'ratio', scope: 'self', resource: 'hp', op: '<=', value: 0.5 },
        value: 90,
      },
      {
        type: 'scale',
        selector: { skillTags: ['buff'], matchMode: 'any' },
        ratio: 1.3,
      },
    ],
  },
},
```

- `basePriority`：默认优先级（0~100）。如果技能本身写了 `priority`，会优先生效。
- `recalcIntervalTick`：多少 tick 重新计算一次优先级（最小 1）。
- `rules`：满足 `when` 条件时才会触发规则。
  - `set`：直接设置优先级。
  - `scale`：按比例缩放当前优先级。
- `selector`：筛选哪些技能被规则影响（`skillIds` 或 `skillTags`）。
- `when` 常用条件类型：
  - `always`（总是生效）
  - `ratio`（资源比例：HP/MP）
  - `distance`（双方距离）
  - `hasStatus`（是否有某状态/标签）
  - `stat`（属性比较）
  - 还可以用 `and` / `or` / `not` 组合条件
- AI 会根据优先级权重选择技能（优先级越高越容易被选中）。

#### 6.3.3 目标距离策略（可选）

```ts
ai: {
  distance: {
    enabled: true,
    defaultMode: 'aggressive',
    modeStrategy: 'fixed',
  },
},
```

- `enabled: true` 才会启用走位策略（不写默认关闭）。
- `defaultMode` 可选：`aggressive` / `balanced` / `cautious` / `escape`。
- `modeStrategy`：
  - `fixed`：始终用默认模式。
  - `conditional`：用 `modeRules` 按条件切换（语法和 `when` 类似）。

**四种模式的区别：**
- `aggressive`：固定贴近目标（目标距离 = 最小值），不看技能射程。
- `balanced`：根据技能射程取“中间距离”，偏正常进攻。
- `cautious`：根据技能射程取“最大距离”，更容易保持远距离。
- `escape`：固定远离目标（目标距离 = 最大值），不看技能射程。

> `balanced / cautious` 会参考技能射程来算距离：
> - simple 模式：优先用即将施放的技能（没有就用兜底技能）。
> - complex 模式：根据优先级权重做加权平均。

> 不需要走位 AI 时，直接不写 `distance` 即可。

### 6.4 敌人模板（必须有 AI）

```ts
const MY_ENEMY: EnemyCharacterTemplate = {
  id: 201,
  name: '新敌人',
  role: 'enemy',
  position: 800,
  size: 40,
  flavorDescription: '一个测试敌人。',
  targetRange: 500,
  baseStats: {
    maxHP: 1500,
    maxMP: 200,
    SPD: 60,
    ATK: 90,
    DEF: 85,
    AGI: 70,
    HIT: 90,
    reach: 50,
    moveSpeed: 90,
    defenseEfficiency: 0.5,
  },
  skillIds: ['my_fireball'],
  ai: {
    mode: 'simple',
    simple: {
      basicSkillTags: ['basic'],
      cycle: [
        { type: 'fixedSkill', skillId: 'my_fireball' },
      ],
    },
  },
}
```

> **敌人必须有 `ai`**，否则会直接报错。

### 6.5 放进 items

```ts
export const customAllies = {
  mode: 'append',
  items: [
    MY_HERO,
  ],
}

export const customEnemies = {
  mode: 'append',
  items: [
    MY_ENEMY,
  ],
}
```

### 6.6 重要提醒

- `skillIds` 必须是 **技能库里真实存在的 ID**。
- `skillIds` / `entryAutoCastSkillIds` 列表内 **不能重复**。
- `entryAutoCastSkillIds` 可选（进入战斗自动施法）。
- 角色 ID 在 ally + enemy 里必须 **全局唯一**（敌我不能撞 ID）。
- UI **只显示第一个 ally + 第一个 enemy**，多角色会进引擎但不会在 UI 全量展示。

---

## 7. 常见报错与解决方案

| 报错信息 | 原因 | 解决方式 |
|---|---|---|
| `mode 非法，仅支持 replace | append` | mode 写错 | 改成 `append` 或 `replace` |
| `items 必须为数组` | items 不是 `[]` | 改成数组 |
| `ally 阵营至少需要 1 名角色` | replace 后为空 | 至少保留 1 个 ally |
| `enemy 阵营至少需要 1 名角色` | replace 后为空 | 至少保留 1 个 enemy |
| `存在重复 id` | ID 冲突 | 改成唯一 ID |
| `角色技能配置存在重复 skillId` | `skillIds` / `entryAutoCastSkillIds` 重复 | 去重 |
| `技能 X 存在重复 effect.id` | 同一技能里 `effects[].id` 重复 | 改成不重复的 id |
| `角色 X 引用了不存在的技能` | skillIds 拼错 | 确认技能已在 `skills.ts` |
| `enemy 角色 X 缺少 ai 配置` | 敌人没写 ai | 加上 `ai` 字段 |
| `custom effect 缺少 executorId` | 用了 `type: 'custom'` | 不用 custom，或写 Mod |
| `未找到状态模板` | statusEffectId 不存在 | 确认 `statusEffects.ts` 里有它 |

---

## 8. 修改前后检查清单

- [ ] 是否只改了 `src/customData/*`？
- [ ] 角色/技能/状态的 `id` 是否全局唯一（敌我不能重复）？
- [ ] ally / enemy 是否至少各 1 个？
- [ ] enemy 是否都有 `ai`？
- [ ] 角色的 `skillIds` / `entryAutoCastSkillIds` 是否都存在且不重复？
- [ ] 每个技能内 `effects[].id` 是否唯一？
- [ ] 技能里的 `statusEffectId` 是否都存在？
- [ ] 若 `skills.ts` / `statusEffects.ts` 用了 `replace`，是否已补全全部需要的技能/状态？
- [ ] 是否避免 `type: 'custom'`（除非你懂 Mod）？
- [ ] 不做 Mod 时，是否删除了 demo `type: 'custom'` 技能及其角色引用？

---

## 9. 下一步

- 添加图片/音效：`user_docs/02-how-to-add-picture-or-sound.md`
- 修改文案/语言/主题：`user_docs/03-how-to-edit-i18n-or-theme.md`
