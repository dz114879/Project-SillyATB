# Project SillyATB

> 当前开发进度：强类型 + 事件驱动 + 固定 Tick 的ATB战斗模拟器原型（Vue 3 + TypeScript + Pinia + Vite）。
> 逻辑与渲染解耦，强调确定性与可扩展（含 Mod 运行时）。

## 项目定位

- 技术栈：**Vue 3 + TypeScript + Pinia + Vite**
- 运行形态：可运行的 ATB 战斗原型
- 核心原则：事件驱动、强类型约束、逻辑/渲染分离、确定性优先

## 快速开始

环境要求：

- Node.js：`^20.19.0 || >=22.12.0`
- npm：建议使用与 Node 版本匹配的较新版本

```bash
npm install
npm run dev
```

常用脚本：

```bash
npm run dev         # 本地开发
npm run type-check  # 仅类型检查
npm run build       # 类型检查 + 构建
npm run preview     # 预览构建产物
```

建议在修改后至少执行：

```bash
npm run type-check
```

## 文档导航

### 开发者文档（引擎/系统/UI）

- [developer_docs/00-index.md](developer_docs/00-index.md)
  - 路线 A：首次接手
  - 路线 B：准备改引擎逻辑
  - 路线 C：准备改 UI 与配置

重点文档：

- [01-overview-and-quickstart.md](developer_docs/01-overview-and-quickstart.md) - 项目定位与运行约束
- [02-codebase-map.md](developer_docs/02-codebase-map.md) - 代码地图与模块职责
- [03-domain-model.md](developer_docs/03-domain-model.md) - 核心数据结构
- [04-engine-loop.md](developer_docs/04-engine-loop.md) - Tick 主循环
- [05-event-pipeline.md](developer_docs/05-event-pipeline.md) - 事件处理与技能效果流水线
- [06-store-boundary.md](developer_docs/06-store-boundary.md) - Store 与响应式边界
- [07-dev-guidelines.md](developer_docs/07-dev-guidelines.md) - 开发风格与修改约束
- [08-playbooks.md](developer_docs/08-playbooks.md) - 常见改动 Playbook
- [09-ui-customization.md](developer_docs/09-ui-customization.md) - UI 可定制化指南
- [10-roadmap.md](developer_docs/10-roadmap.md) - 当前能力与下一步规划
- [11-settings-catalog.md](developer_docs/11-settings-catalog.md) - 设置目录与编辑指南
- [12-mod-system.md](developer_docs/12-mod-system.md) - Mod 系统架构与生命周期

### 玩家 / 配置 / 素材文档

- [user_docs/00-user-docs-index.md](user_docs/00-user-docs-index.md)

### Mod 作者文档

- [modder_docs/mod-system-v1.md](modder_docs/mod-system-v1.md)
- Built-in Mods：
  - [built-in-mods-docs/field-effect.md](modder_docs/built-in-mods-docs/field-effect.md)
  - [built-in-mods-docs/dodge-and-crit.md](modder_docs/built-in-mods-docs/dodge-and-crit.md)
  - [built-in-mods-docs/dialogue-bubble.md](modder_docs/built-in-mods-docs/dialogue-bubble.md)
  - [built-in-mods-docs/bullet-time.md](modder_docs/built-in-mods-docs/bullet-time.md)

---

如需进一步了解结构与改动落点，请从开发者文档索引开始阅读。

## 许可证

本项目采用 **AGPL-3.0-only + Commons Clause License Condition v1.0** 授权。
该组合属于非 OSI 认可的开源许可，并附加了禁止销售/收费服务的限制。
详情请参阅 [LICENSE](LICENSE)。