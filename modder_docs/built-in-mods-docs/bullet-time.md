# Built-in Mod：子弹时间（mod.bulletTime）

## 1. 功能概览

`mod.bulletTime` 用于承载“子弹时间”相关设置与行为开关，覆盖两类能力：

1. 手动子弹时间（控制栏按钮 `toggleSlowMotion`）
2. 自动子弹时间（行动槽就绪时自动进入，施放或超时退出）

当前 manifest：

- `id`: `mod.bulletTime`
- `order`: `55`

---

## 2. 启用方式

在 `src/mods/enabledMods.ts` 中启用：

```ts
{ enabled: true, mod: bulletTimeMod, settings: bulletTimeSettings }
```

当从 `enabledMods` 中移除该 mod 后：

- 子弹时间按钮不显示
- 自动子弹时间逻辑不触发（包含相关系统日志）
- 设置面板中该 mod 的设置项不出现

保留行为（不受该 mod 开关影响）：

- 手动调速按钮（`timeScaleDown/timeScaleUp`）仍可用
- `battle-view--slow` 视觉边框效果逻辑保持现状（仅在慢动作状态时出现）

---

## 3. 设置项（category: `mod`）

定义文件：`src/mods/builtInMods/bulletTime/settings.ts`

- `mod.bulletTime.enabled`（boolean，默认 `true`）
- `mod.bulletTime.allowManualToggle`（boolean，默认 `true`）
- `mod.bulletTime.autoWhenReady`（boolean，默认 `false`）
- `mod.bulletTime.autoMode`（select，默认 `"untilCast"`）
  - `untilCast`
  - `untilCastOrTimeout`
- `mod.bulletTime.autoMaxDurationTick`（number，默认 `20`）

依赖链：

- `allowManualToggle` dependsOn `enabled === true`
- `autoWhenReady` dependsOn `enabled === true`
- `autoMode` dependsOn `autoWhenReady === true`
- `autoMaxDurationTick` dependsOn `autoMode === 'untilCastOrTimeout'`

---

## 4. 运行时消费位置

- `src/app/battle/composables/useBattleControls.ts`
  - 按 `enabled + allowManualToggle` 决定按钮可见与可用
- `src/app/battle/composables/useBattleAutoSlowMotion.ts`
  - 按 `enabled + autoWhenReady + autoMode + autoMaxDurationTick` 驱动自动会话
- `src/app/battle/composables/useBattleRuntimeSettingsSync.ts`
  - 当 `enabled = false`（或 mod 未注册）且当前慢动作开启时，强制退出并恢复默认倍速

实现细节：以上逻辑都包含“mod 是否已注册”的守卫（通过 `getSettingDefinition(...) !== null` 判断），保证未启用 mod 时不会误走兜底默认值。

---

## 5. 旧 key 迁移说明

为兼容历史存档，`loadSettings` 会在归一化前自动映射旧 key（新 key 优先）：

- `gameplay.allowBulletTime` -> `mod.bulletTime.enabled`
- `gameplay.allowManualToggleBulletTime` -> `mod.bulletTime.allowManualToggle`
- `gameplay.autoBulletTimeWhenReady` -> `mod.bulletTime.autoWhenReady`
- `gameplay.autoBulletTimeMode` -> `mod.bulletTime.autoMode`
- `gameplay.autoBulletTimeMaxDurationTick` -> `mod.bulletTime.autoMaxDurationTick`
