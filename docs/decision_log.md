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
## 2026-05-24：建议卡片采用可执行 action 协议
**状态**：Accepted

**背景**：Flutter 已展示智能建议卡片，但用户点击后需要直接推动筛选或排序，否则“建议”只停留在说明文本，无法形成识别 -> 决策的闭环。

**决策**：
- 前端读取后端 `SuggestionCard.action` 和 `SuggestionCard.params`，按 action 执行对应交互。
- `sort` 类建议调用后端 `POST /api/v1/product/sort`，复用后端排序规则。
- `filter` 类建议优先在当前结果集内做轻量筛选，例如官方店筛选；后续可扩展为统一筛选 API。
- Flutter `Product` 保留接口返回的原始 JSON，以便排序请求仍满足后端 Product Schema。

**影响**：
- 建议卡片从展示组件升级为可执行入口。
- 后端排序逻辑成为前端列表排序的单一规则来源。
- 后续接入 LLM 生成建议时必须保证 action/params 符合 API Schema。

---
## 2026-05-24：属性修正先采用显式字段修正
**状态**：Accepted

**背景**：属性修正最终可由 LLM 理解自然语言完成，但当前演示更需要稳定可验证的字段修正闭环。

**决策**：
- 后端新增 `POST /api/v1/product/correct`，接收当前属性、修正字段和值。
- Mock 阶段只支持显式字段：`category`、`brand`、`model`、`color`、`size`。
- 修正后后端重新检索商品，并返回更新后的属性、商品列表和统计。
- Flutter 先把类目、品牌、型号做成可点击标签，后续再扩展自然语言修正对话。

**影响**：
- 属性修正可以在无 LLM 环境下稳定演示。
- 后续接入 `correction_v1` Prompt 时，可以复用相同 API 响应结构。

---

## 2026-05-24：跨平台比价先以统计面板交付
**状态**：Accepted

**背景**：建议策略已经能生成跨平台比价候选，但前端缺少可见的比价统计，用户无法快速比较平台价差。

**决策**：
- 后端 `ProductStats` 增加 `platformStats`，按平台返回数量、最低价和均价。
- Flutter 在结果区展示跨平台比价面板，覆盖总最低价、总均价、商品数和平台维度统计。
- 本地建议筛选后由 Flutter 重新计算统计，保证列表变化后统计同步。

**影响**：
- P1 跨平台比价能力先以 Mock 统计形式可见。
- 后续接真实平台 API 或数据库时，可沿用相同 `stats` 响应结构。

---

## 2026-05-24：先落地 AI Provider 抽象和 Mock 降级
**状态**：Accepted

**背景**：火山引擎真实调用需要密钥、模型端点和签名请求实现，但当前开发仍需要稳定的 Mock 闭环。

**决策**：
- 新增 `AIProvider` 接口，识别服务只依赖 Provider，不直接写死 Mock 推断逻辑。
- 新增 `MockAIProvider` 承载当前识别 Mock 逻辑。
- 新增 `VolcengineAIProvider` 占位实现，真实签名客户端后续补齐。
- `AI_PROVIDER=volcengine` 但密钥缺失时降级为 Mock，并在健康检查中暴露降级原因。

**影响**：
- 后续接入火山引擎时只需要实现 Provider，不需要重写识别服务主流程。
- 无密钥环境继续可开发、测试和演示。
- 健康检查可以区分配置 Provider 和实际启用 Provider。

---

## 2026-05-24：建议生成改为策略引擎
**状态**：Accepted

**背景**：单个 `generateSuggestions` 函数可以支撑 Mock 演示，但不利于持续增加价格、平台、店铺、评分、预算和用户行为等推荐策略。

**决策**：
- 后端建议生成改为 `SuggestionStrategy[]` 策略列表。
- 每个策略接收统一 `SuggestionContext`，根据商品统计决定是否产出 `SuggestionCard`。
- 统一按 `priority` 排序并限制返回数量。
- 前端继续只依赖 `action + params` 执行动作，避免和具体策略类型强绑定。

**影响**：
- 新增推荐策略只需要添加一个策略对象，不必改动主流程。
- 后续 LLM 建议生成可以作为策略之一，或用于改写策略候选的标题与说明。
- 策略输出仍遵循既有 `SuggestionCard` Schema，前端兼容当前协议。

---
