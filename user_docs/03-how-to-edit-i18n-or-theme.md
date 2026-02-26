# 03 如何修改本地化（i18n）或主题

---

## 0. TL;DR（最短流程）

- **只改文案**：改 `src/locales/zh-CN/*` 或 `src/locales/en-US/*`。
- **只改配色**：改 `src/styles/themes/default.css` 或 `src/styles/themes/dark.css`。
- **新增语言**：要加文件 + 改 `useI18n.ts` / `base.ts` / `settingUiEffects.ts` / `battleSettings.catalog.ui.json`。
- **新增主题**：加 `custom.css` + 在 `main.ts` import + 改 `base.ts` / `settingUiEffects.ts` / `battleSettings.catalog.ui.json`。

---

## 1. 需要改哪些文件

### 1.1 本地化（文案）文件

```
src/locales/
├─ zh-CN.ts
├─ en-US.ts
├─ zh-CN/
│  ├─ core.ts
│  ├─ battle.ts
│  ├─ settings.ts
│  └─ debug.ts
└─ en-US/
   ├─ core.ts
   ├─ battle.ts
   ├─ settings.ts
   └─ debug.ts
```

> **改文案 = 改 `zh-CN/*` 或 `en-US/*`**。  
> `zh-CN.ts` / `en-US.ts` 只是“拼接入口”，一般不用改。

### 1.2 主题（配色）文件

```
src/styles/themes/
├─ default.css   # 默认主题
└─ dark.css      # 暗色主题
```

### 1.3 设置项（语言/主题下拉）

```
src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json
```

- `ui.locale` 控制语言列表
- `ui.theme` 控制主题列表

---

## 2. 修改已有文案（最简单）

> 适合“只改按钮文字 / 提示文案”的场景。

### 2.1 找到对应语言文件

- 中文：`src/locales/zh-CN/*.ts`
- 英文：`src/locales/en-US/*.ts`

常见文件说明：

| 文件 | 内容示例 |
|---|---|
| `core.ts` | 启动页、加载页、通用文案 |
| `battle.ts` | 战斗 UI 文案、按钮、提示 |
| `settings.ts` | 设置面板标题/按钮 |
| `debug.ts` | 调试面板文案 |

### 2.2 修改示例

比如把“开始”改成“开战”——位置在 `battle.controls.start`：

```ts
export const zhCNBattle = {
  controls: {
    start: '开战',
  },
}
```

### 2.3 注意事项（很重要）

- **不要删 key 名**（如 `controls`, `start`）。
- **不要删花括号变量**：例如 `"目标距离：{value}"` 的 `{value}` 必须保留。
- 如果某个 key 缺失，UI 会直接显示 key 本身（比如 `battle.controls.start`）。

---

## 3. 新增语言（进阶，建议交给 AI）

> 下面是完整流程，按顺序做，不要跳步。

### 3.1 新建语言文件夹 + 文案文件

以 `ja-JP` 为例：

```
src/locales/ja-JP/
├─ core.ts
├─ battle.ts
├─ settings.ts
└─ debug.ts
```

你可以复制 `en-US/*` 作为模板，再把文案翻译成目标语言。

### 3.2 新建聚合入口文件

新建：`src/locales/ja-JP.ts`

```ts
import { composeLocaleBundle } from './_shared/composeLocale'
import type { LocaleMessageBundle } from './_shared/types'
import { jaJPBattle } from './ja-JP/battle'
import { jaJPCore } from './ja-JP/core'
import { jaJPDebug } from './ja-JP/debug'
import { jaJPSettings } from './ja-JP/settings'

const jaJP: LocaleMessageBundle = composeLocaleBundle([
  jaJPCore,
  jaJPBattle,
  jaJPSettings,
  jaJPDebug,
])

export default jaJP
```

### 3.3 注册到 `useI18n`

文件：`src/app/battle/useI18n.ts`

```ts
import jaJP from '@/locales/ja-JP'

const LOCALE_TABLE = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ja-JP': jaJP,
}
```

### 3.4 扩展语言类型 + 归一化

1) `src/domain/battle/types/base.ts`

```ts
export type BattleLocaleCode = 'zh-CN' | 'en-US' | 'ja-JP'
```

2) `src/app/battle/composables/settings/settingUiEffects.ts`

```ts
export function normalizeLocaleCode(value: BattleSettingValue): BattleLocaleCode {
  if (value === 'en-US') return 'en-US'
  if (value === 'ja-JP') return 'ja-JP'
  return 'zh-CN'
}
```

### 3.5 在设置项里加语言选项

文件：`src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`

在 `ui.locale.options` 里加一条：

```json
{
  "value": "ja-JP",
  "label": "日本語"
}
```

> 说明：`label` 会直接显示在 UI 中，**它不是自动翻译的**。

---

## 4. 修改已有主题（只改配色）

### 4.1 默认主题

文件：`src/styles/themes/default.css`

- `:root` 下的 `--atb-*` 都是主题变量。
- 你可以直接改颜色值。

示例：

```css
:root {
  --atb-bg: #fefce8;          /* 背景色 */
  --atb-panel-bg: #ffffff;    /* 面板底色 */
  --atb-text-color: #1f2937;  /* 文字颜色 */
}
```

### 4.2 暗色主题

文件：`src/styles/themes/dark.css`

- 作用范围是 `[data-atb-theme='dark']`。
- 改法同上。

---

## 5. 新增主题（custom）

> 适合“想新增一个全新主题”的场景。

### 5.1 新建主题文件

`src/styles/themes/custom.css`

```css
[data-atb-theme='custom'] {
  --atb-bg: #0a0a0a;
  --atb-panel-bg: #111111;
  --atb-text-color: #f5f5f5;
  /* 其他 --atb-* 变量照着 default.css 写 */
}
```

### 5.2 在 main.ts 引入

文件：`src/main.ts`

```ts
import './styles/themes/custom.css'
```

### 5.3 扩展主题类型 + 归一化

1) `src/domain/battle/types/base.ts`

```ts
export type BattleThemeCode = 'default' | 'dark' | 'custom'
```

2) `src/app/battle/composables/settings/settingUiEffects.ts`

```ts
export function normalizeThemeCode(value: BattleSettingValue): BattleThemeCode {
  if (value === 'dark') return 'dark'
  if (value === 'custom') return 'custom'
  return 'default'
}
```

### 5.4 在设置项里加主题选项

文件：`src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`

在 `ui.theme.options` 里加一条：

```json
{
  "value": "custom",
  "label": "自定义主题"
}
```

---

## 6. 设置默认语言 / 默认主题

文件：`src/app/battle/configs/catalogParts/battleSettings.catalog.ui.json`

- 默认语言：`ui.locale.default`
- 默认主题：`ui.theme.default`

示例：

```json
"default": "en-US"
```

> **如果你改了 default 却没生效**，通常是因为本地设置已缓存：  
> 打开浏览器控制台执行：

```js
localStorage.removeItem('atb:battle-settings')
```

或在设置目录 `battleSettings.catalog.meta.json` 里提升 `version`。

---

## 7. 常见错误与排查

- [ ] 文案中删了 `{value}`、`{count}` 这类变量 → UI 会显示异常
- [ ] 新语言只加了文件，但没改 `useI18n.ts` / `base.ts` / `settingUiEffects.ts`
- [ ] 新主题忘记在 `main.ts` import → 样式完全不生效
- [ ] 设置项 `label` 还是旧语言 → 因为 `label` 来自 JSON，本身不会自动翻译

---

## 8. 交给 AI 的提示模板

你可以把下面内容直接发给 AI：

> “请根据 user_docs/03-how-to-edit-i18n-or-theme.md 完成以下任务：
> 1. 把中文文案中 battle.controls.start 改成『开战』
> 2. 新增语言 ja-JP（翻译可先用英文占位）
> 3. 新增主题 custom，并在设置里可选
> 修改完成后告诉我改了哪些文件。”
