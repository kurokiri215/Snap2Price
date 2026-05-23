# 决策记录

> 记录影响架构、接口、数据模型、AI 流程和交付方式的重要决定。新记录追加在顶部。

---

## 2026-05-23：先建立后端 Mock 可验证底座

**状态**：Accepted

**背景**：项目尚无代码目录。为了让后续 AI 能小步推进并持续验证，需要先建立后端基础服务和 Mock 数据，而不是直接接入真实 AI。

**决策**：

- 创建 `backend/` TypeScript Express 项目，先实现 `GET /api/v1/health`。
- 使用统一 API 响应格式、集中错误处理、Zod 环境变量校验和 pino 日志。
- 创建根目录与后端 `.env.example`，默认 `AI_PROVIDER=mock`。
- 创建 `scripts/generate_mock_data.mjs`，生成 `data/mock_products.json`，覆盖淘宝、京东、拼多多以及 6 个类目。

**影响**：

- 后续 `product/recognize`、`filter/parse`、`suggestion/generate` 可以先基于 Mock 数据实现闭环。
- 无火山引擎密钥时仍可开发、测试和演示。
- 真实 AI Provider 可在 P3 阶段按接口替换。

---

## 2026-05-23：采用文档驱动的 AI 开发流程

**状态**：Accepted

**背景**：项目已有较完整的需求、架构、API、数据、AI 流程文档，但缺少 AI 代理可直接执行的任务状态、工作协议和验收机制。

**决策**：

- 新增 `ai_development_guide.md` 作为 AI 工作协议。
- 新增 `task_backlog.md` 作为任务入口和状态板。
- 新增 `acceptance_checklist.md` 作为每次开发完成前的验收标准。
- 新增 `decision_log.md` 记录后续关键取舍。
- 重写 `docs/README.md` 和 `development_plan.md`，把文档索引改造成执行入口。

**影响**：

- 后续 AI 代理应优先从 `task_backlog.md` 选择任务。
- 每次代码改动必须同步更新相关设计文档。
- 当前 P0 目标调整为先打通 Mock 可演示闭环，再接入真实火山引擎 AI。
