# Built-in Mod：场地效果扩展（mod.fieldEffect）

## 1. 功能概览

`mod.fieldEffect` 是一个“场地内容包 + 执行器”内置 mod，包含三部分：

1. 向注册表追加场地效果定义（`fieldEffects`）
2. 向注册表追加技能（`skills`）
3. 注册 custom effect executor：`mod.fieldEffect.applyFieldState`

当前 manifest：

- `id`: `mod.fieldEffect`
- `order`: `40`

---

## 2. 启用方式

在 `src/mods/enabledMods.ts` 中启用：

```ts
{ enabled: true, mod: fieldEffectMod, settings: fieldEffectSettings }
```

移除后影响：

- `mod.fieldEffect` 追加的场地定义与技能不会注入
- 使用 `executorId: 'mod.fieldEffect.applyFieldState'` 的 custom effect 会因执行器未注册而失败
- 设置面板中的场地 mod 设置项消失

---

## 3. 当前内置内容

### 3.1 内置场地定义

文件：`src/mods/builtInMods/fieldEffect/data/fieldEffects.ts`

- `emerald_domain`（映射状态：`guard_ice_buff`）
- `crimson_domain`（映射状态：`battle_focus_buff`）

字段类型来自：`src/domain/battle/types/fieldEffect.ts`

```ts
type FieldEffectDefinition =
  | { type: 'status'; id; name; statusEffectId; ... }
  | { type: 'custom'; id; name; ... }
```

### 3.2 内置技能

文件：`src/mods/builtInMods/fieldEffect/data/skills.ts`

- `demo_custom_apply_field_emerald`
- `demo_custom_apply_field_crimson`

它们都通过 custom effect 调用：

- `executorId: 'mod.fieldEffect.applyFieldState'`
- `payload.effectId` 指向场地定义 id
- `payload.durationType: 'tick'`
- `payload.remaining: 60`

### 3.3 设置项

文件：`src/mods/builtInMods/fieldEffect/settings.ts`

- `mod.fieldEffectRespectStatusImmunity`（boolean，默认 `false`）

含义：开启后，场地状态在作用到角色前，会先经过状态免疫过滤。

---

## 4. executor 入参约定（你自定义技能时最关键）

实现文件：`src/mods/builtInMods/fieldEffect/executors/applyFieldState.ts`

可用 payload：

- `effectId: string`（推荐）
- `fieldId: string`（兼容别名）
- `durationType: 'tick' | 'infinite'`（不传默认 `tick`）
- `remaining: number`（仅 `tick` 有效，不传默认 `4`，最小为 `1`）
- `tags: string[]`

行为要点：

- 全局同一时刻只有一个 `fieldState`，新场地会覆盖旧场地
- `durationType='tick'` 会每 tick 衰减，归零后自动清空
- `durationType='infinite'` 时 `remaining=-1`，不会自然衰减
- `effectId` 找不到定义会返回 `invalid_field_state_payload`

---

## 5. 如何基于现状做自定义（重点）

### 方案 A：直接扩展 built-in mod（最直观）

### 步骤 1：新增场地定义

在 `src/mods/builtInMods/fieldEffect/data/fieldEffects.ts` 追加：

```ts
{
  id: 'azure_domain',
  name: '湛蓝领域',
  iconId: 'azure_domain',
  flavorDescription: '潮汐魔力在地表流转。',
  detailDescription: '场地效果：借用持续治疗模板。',
  type: 'status',
  statusEffectId: 'regen_tide_hot',
}
```

### 步骤 2：新增施放该场地的技能

在 `src/mods/builtInMods/fieldEffect/data/skills.ts` 追加：

```ts
{
  id: 'demo_custom_apply_field_azure',
  name: '湛蓝领域',
  tags: ['mod', 'field'],
  minRange: 0,
  maxRange: 0,
  cooldownTick: 6,
  castTimeTick: 0,
  recoveryTick: 1,
  canMoveWhileCast: true,
  targetType: 'self',
  cost: { mp: 14 },
  effects: [
    {
      id: 'e_field_set_azure',
      type: 'custom',
      eventType: 'SkillEffectApply',
      delivery: 'instant',
      executorId: 'mod.fieldEffect.applyFieldState',
      payload: {
        effectId: 'azure_domain',
        durationType: 'tick',
        remaining: 80,
      },
    },
  ],
}
```

### 步骤 3：把技能挂到角色

例如在 `src/customData/allies.ts` 的 `skillIds` 加入：

```ts
'demo_custom_apply_field_azure'
```

### 步骤 4（可选）：补图标

- 技能图标：`src/customData/assetManifest.ts -> skillIcons`
- 场地图标：`src/customData/assetManifest.ts -> fieldEffectIcons`

---

### 方案 B：不改 built-in 源码，用 customData 追加

你也可以在以下文件追加数据：

- `src/customData/fieldEffects.ts`
- `src/customData/skills.ts`

只要技能里 `executorId` 仍使用 `mod.fieldEffect.applyFieldState` 即可。

适合：你想保留 upstream 内置 mod 文件不动，只做项目级配置。

---

### 方案 C：高级扩展（自定义场地行为）

如果你不满足于“场地映射状态模板”，可新建 mod：

- 追加 `type: 'custom'` 的场地定义
- 再注册你自己的 custom executor（或覆盖现有 executor）
- 在 executor 里直接操作 `setFieldState / clearFieldState`，实现特殊规则

---

## 6. 常见排查

- **场地技能放了但没效果**
  - 检查 `effectId` 是否存在于场地定义表
  - 检查 `mod.fieldEffect` 是否启用（执行器是否已注册）
- **场地怎么会突然消失**
  - `tick` 持续会自动衰减到 0 并清空
- **为什么某个角色不吃场地状态**
  - 若开启 `mod.fieldEffectRespectStatusImmunity`，该角色可能被免疫过滤
