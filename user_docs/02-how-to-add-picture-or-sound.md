# 02 如何添加图片或音效资源

---

## 0. TL;DR（最短流程）

1. **本地资源**：把文件放到 `src/assets/` 对应目录，**文件名 = ID**。
2. **远程资源**：填 `src/customData/assetManifest.ts`（背景图在 `arenaBackgroundImages` 字段）。
3. **新背景图**：还要在 `battleSettings.catalog.ui.json` 里加选项，UI 才能选。
4. **目前音效只有 3 个 key**：`castStart` / `hit` / `fullCharge`。

---

## 1. 需要改哪些文件 / 文件夹

```
src/assets/                        # 本地资源目录
├─ avatars/                        # 角色头像
├─ portraits/                      # 角色立绘
├─ skills/                         # 技能图标
├─ status-effects/                 # 状态图标
├─ field-effects/                  # 场地图标
├─ arenaBackgroundImage/           # 战场背景图
└─ sound-effects/                  # 音效

src/customData/
└─ assetManifest.ts                # 远程资源清单（含背景图）

src/app/battle/configs/catalogParts/
└─ battleSettings.catalog.ui.json  # 背景图选项（UI 可选列表）
```

> **只改以上路径**。  
> 不要改 `src/data/**`（那是内置库）。

---

## 2. 两种方式：本地 or 远程

### 2.1 本地资源（推荐）

- 你只需要把文件放进正确的目录，并且**文件名等于 ID**。
- 不需要写任何 URL。
- **支持的图片格式**：`png / jpg / jpeg / webp / avif / gif / svg`  
  **支持的音频格式**：`wav / mp3 / ogg / m4a / webm`

### 2.2 远程资源（URL）

- 在 `src/customData/assetManifest.ts` 填 URL。
- URL 必须带协议：`http://` / `https://` / `data:` / `blob:`。  
  例如 `https://example.com/icon.png`，不要写 `./icon.png`。
- **同 ID 的远程资源会覆盖本地资源**。

---

## 3. 本地资源命名规则（速查表）

> **可以建子文件夹**，系统只看**文件名**，不看文件夹名。

| 资源类型 | 放置目录 | 命名规则（文件名=ID） | 说明 | 示例文件名 |
|---|---|---|---|---|
| 角色头像 | `src/assets/avatars/` | 角色 ID（数字） | 小头像 | `1.png`、`character-1.webp` |
| 角色立绘 | `src/assets/portraits/` | 角色 ID（数字） | 大图/立绘 | `2.jpg`、`char_2.png` |
| 技能图标 | `src/assets/skills/` | `skill.id` 或 `skill.iconId` | 技能按钮图标 | `my_fireball.png` |
| 状态图标 | `src/assets/status-effects/` | `statusEffect.id` | 状态栏图标 | `poison.png` |
| 场地图标 | `src/assets/field-effects/` | `fieldState.id` 或 `fieldState.iconId` | 场地效果图标 | `lava_field.png` |
| 背景图 | `src/assets/arenaBackgroundImage/` | 自定义背景 ID | 战场背景图 | `forest_night.jpg` |
| 音效 | `src/assets/sound-effects/` | 仅允许固定 key | 战斗音效 | `hit.wav` |

> 头像/立绘命名说明：`character-1.png`、`char_1.png`、`1.png` 都可以；系统会自动解析出角色 ID。

---

## 4. 关键资源的详细说明

### 4.1 角色头像 / 立绘（avatars / portraits）

- **按角色 ID 命名**（与 `allies.ts / enemies.ts` 的 `id` 一致）。
- 头像与立绘可以只做其中一个，另一个会显示空/透明占位。
- 如果你在角色数据里手动写了 `assets.avatar / assets.portrait`，它会**覆盖**这里的自动匹配。

### 4.2 技能图标（skills）

图标匹配顺序：

1. `skill.iconId`（如果你在技能里写了）
2. `skill.id`
3. `default_icon`（如果你提供了默认图标）
4. 再不行就显示技能名的首字母

**示例：给技能指定独立图标**

```ts
const MY_FIREBALL: Skill = {
  id: 'my_fireball',
  name: '火球术',
  iconId: 'fire_icon',
  tags: ['magic'],
  minRange: 80,
  maxRange: 600,
  cooldownTick: 5,
  castTimeTick: 2,
  recoveryTick: 1,
  canMoveWhileCast: false,
  targetType: 'singleEnemy',
  cost: { mp: 20 },
  effects: [
    { id: 'my_fireball_damage', type: 'damage', eventType: 'DamageApply', basePower: 120 },
  ],
}
```

对应图标文件：

```
src/assets/skills/fire_icon.png
```

### 4.3 状态图标（status-effects）

- **文件名必须等于状态 ID**。例：`poison.png` 对应 `id: 'poison'`。
- 可以提供 `default_icon.png` 作为兜底图标。
- 同名文件重复会被忽略并回退到 `default_icon` / 文字。

### 4.4 场地图标（field-effects）

- 图标 ID 来自 `fieldState.id` 或 `fieldState.iconId`。
- 可提供 `default_icon.png` 做兜底。

### 4.5 战场背景图（arenaBackgroundImage）

本地背景图步骤：

1. 把背景图放到 `src/assets/arenaBackgroundImage/`。
2. 文件名就是背景 ID，例如 `forest_night.jpg`。
3. **去 settings 里加选项**（UI 才能选）：

```json
{
  "value": "forest_night",
  "label": "森林·夜晚"
}
```

文件位置：`src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`。

---

## 5. 远程资源（assetManifest）

### 5.1 编辑 assetManifest

文件：`src/customData/assetManifest.ts`

- 只改引号里的 URL，不要删 `Object.freeze`。
- URL 必须带协议：`http://` / `https://` / `data:` / `blob:`。

**完整示例：**

```ts
export const assetManifest: Readonly<AssetManifest> = Object.freeze({
  avatars: Object.freeze({
    1: 'https://example.com/avatars/hero.png',
  }),
  portraits: Object.freeze({
    1: 'https://example.com/portraits/hero.png',
  }),
  statusEffectIcons: Object.freeze({
    default_icon: 'https://example.com/icons/status/default.png',
    poison: 'https://example.com/icons/status/poison.png',
  }),
  fieldEffectIcons: Object.freeze({
    default_icon: 'https://example.com/icons/field/default.png',
    lava_field: 'https://example.com/icons/field/lava.png',
  }),
  skillIcons: Object.freeze({
    default_icon: 'https://example.com/icons/skill/default.png',
    my_fireball: 'https://example.com/icons/skill/fireball.png',
    fire_icon: 'https://example.com/icons/skill/fire.png',
  }),
  arenaBackgroundImages: Object.freeze({
    forest_night: 'https://example.com/backgrounds/forest_night.jpg',
  }),
  soundEffects: Object.freeze({
    castStart: 'https://example.com/sfx/castStart.mp3',
    hit: 'https://example.com/sfx/hit.mp3',
    fullCharge: 'https://example.com/sfx/fullCharge.mp3',
  }),
})
```

> 同 ID 的远程资源会覆盖本地资源。

### 5.2 远程背景图（arenaBackgroundImages）

文件：`src/customData/assetManifest.ts`

```ts
  arenaBackgroundImages: Object.freeze({
    forest_night: 'https://example.com/backgrounds/forest_night.jpg',
  }),
```

再去 settings 里加选项（同第 4.5 节）。

---

## 6. 音效规则（sound-effects）

目前只有 3 个音效 key：

- `castStart`：开始吟唱
- `hit`：命中
- `fullCharge`：蓄力条满

**本地音效：**

```
src/assets/sound-effects/castStart.mp3
src/assets/sound-effects/hit.wav
src/assets/sound-effects/fullCharge.wav
```

**远程音效：**写在 `assetManifest.soundEffects`。  
> 音效是用 `fetch()` 拉取的，远程服务器需要允许跨域（CORS），否则可能播放失败。

---

## 7. 资源冲突 / 重复命名时的处理规则

- 技能图标 / 状态图标 / 场地图标：同一 ID 命中多个本地文件时，会回退到 `default_icon`（若没有则用文字占位）。
- 音效：同一 key 命中多个本地文件时，会按文件路径排序取第一个。
- 背景图：同一 ID 在本地/远程重复时，后者会覆盖前者（控制台会提示）。

---

## 8. 常见错误与自检清单

- [ ] **文件名是否和 ID 完全一致？**（大小写/下划线也要一致）
- [ ] **有没有把文件放错目录？**（skills vs status-effects 很容易弄混）
- [ ] **URL 是否带协议？**（`https://` / `http://` / `data:` / `blob:`）
- [ ] **背景图是否加了 settings 选项？**（不加就选不到）
- [ ] **音效 key 是否只用三种？**（`castStart / hit / fullCharge`）
- [ ] **重复文件名** 会导致回退到 `default_icon` 或文字占位

> 如果 UI 里出现 `?`、文字缩写、或透明占位，通常就是**命名不匹配**或**资源加载失败**。

---

## 9. 不确定该写什么？

直接把这段话给AI：
> “请根据 user_docs/02-how-to-add-picture-or-sound.md，把以下资源接入：
> - 角色 ID = 3 的头像（URL：...）
> - 技能 my_fireball 的图标（本地文件名：...）
> - 新背景图 forest_night（本地/远程…）
> 然后帮我改对应文件。”
