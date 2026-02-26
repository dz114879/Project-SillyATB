# ATB 文档导航

---

## 推荐阅读路径

### 路线 A：首次接手（10~20 分钟）

1. [01-overview-and-quickstart.md](./01-overview-and-quickstart.md)
2. [02-codebase-map.md](./02-codebase-map.md)
3. [03-domain-model.md](./03-domain-model.md)
4. [04-engine-loop.md](./04-engine-loop.md)
5. [05-event-pipeline.md](./05-event-pipeline.md)

### 路线 B：准备改引擎逻辑

1. [03-domain-model.md](./03-domain-model.md)
2. [04-engine-loop.md](./04-engine-loop.md)
3. [05-event-pipeline.md](./05-event-pipeline.md)
4. [07-dev-guidelines.md](./07-dev-guidelines.md)
5. [08-playbooks.md](./08-playbooks.md)

### 路线 C：准备改 UI 与配置

1. [06-store-boundary.md](./06-store-boundary.md)
2. [07-dev-guidelines.md](./07-dev-guidelines.md)
3. [09-ui-customization.md](./09-ui-customization.md)
4. [11-settings-catalog.md](./11-settings-catalog.md)（含 debug 日志显示过滤与 dependsOn 层级缩进说明）

## 全量目录

- [01-overview-and-quickstart.md](./01-overview-and-quickstart.md) - 项目定位与启动方式（含 AI Coding Agent 速览与真实运行约束）
- [02-codebase-map.md](./02-codebase-map.md) - 代码地图与模块职责（含日志元信息与过滤链路）
- [03-domain-model.md](./03-domain-model.md) - 核心数据结构
- [04-engine-loop.md](./04-engine-loop.md) - Tick 主循环
- [05-event-pipeline.md](./05-event-pipeline.md) - 事件处理约定与 handler 注册
- [06-store-boundary.md](./06-store-boundary.md) - Store 与响应式边界
- [07-dev-guidelines.md](./07-dev-guidelines.md) - 开发风格与修改约束
- [08-playbooks.md](./08-playbooks.md) - 常见改动 Playbook
- [09-ui-customization.md](./09-ui-customization.md) - UI 可定制化开发指南
- [10-roadmap.md](./10-roadmap.md) - 当前能力与下一步规划
- [11-settings-catalog.md](./11-settings-catalog.md) - 统一设置目录（分片 + 聚合入口）编辑指南（含调试日志开关）
- [12-mod-system.md](./12-mod-system.md) - Mod 系统架构、生命周期、custom effect 与回归清单
