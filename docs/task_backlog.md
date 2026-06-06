# 任务看板

> 本文件是 AI 代理的主要执行入口。每次开发前选择最高优先级的 `Ready` 或 `In Progress` 任务；完成后更新状态、验证结果和下一步。

---

## 当前阶段

| 字段 | 内容 |
|------|------|
| 当前阶段 | Phase 8：面向评审优化与本地 Demo 交付 |
| 当前目标 | 围绕评审标准完成演示用例、本地交付说明、AI 可解释性、隐私合规和答辩材料 |
| P0/P1 闭环 | 图片输入 -> 后端识别 -> 商品检索 -> 商品列表 -> 建议卡片 -> 自然语言筛选 -> 比价统计 -> 属性修正 |
| 最新更新 | 2026-06-06 |

---

## 近期更新

### 2026-06-06：PostgreSQL 商品数据源接入

- 状态：Review
- 范围：新增 `pg` 驱动、`PostgresDataSource`、`DATA_SOURCE=mock|postgres` 配置、请求级 `runtime.dataSource=mock|postgres` 切换，以及 Mock 商品导入 PostgreSQL 脚本。
- 追加：`npm run db:import:mock` 已将 `data/mock_products.json` 中 3620 条商品导入 PostgreSQL。
- 追加：默认仍为 `DATA_SOURCE=mock`，评委无需 Redis/PostgreSQL 也能快速试用；配置 PostgreSQL 后可切换到 `postgres` 数据源展示生产级能力。
- 验证：后端 `npm run typecheck` 通过；`npm run build` 通过；`npm test` 在授权非沙箱环境通过 8 个测试文件、22 个测试；API 级 `runtime.dataSource=postgres` 查询返回 200。

### 2026-06-05：生产级数据管理与分布式高并发能力专项

- 状态：Done
- 范围：在 `codex/prod-data-concurrency` 分支中开发，新增 Redis 分布式请求保护、索引化商品目录和 PostgreSQL 建表索引脚本。
- 追加：`REQUEST_GUARD_STORE=redis` 时，多个 Node.js 实例通过 Redis 共享限流和并发计数；默认 `memory` 模式继续支持本地 Demo。
- 追加：`ProductCatalog` 为 Mock 商品建立类目、品牌、颜色、店铺类型和 id 索引，减少结构化筛选的全量扫描。
- 追加：新增 `backend/sql/001_product_schema.sql`，包含商品表、识别会话表、组合索引、JSONB 索引和 `pg_trgm` 模糊搜索索引。
- 验证：后端 `npm run typecheck` 通过；`npm run build` 通过；`npm test` 在授权非沙箱环境通过 8 个测试文件、22 个测试。

### 2026-06-05：补齐数据管理与高并发请求保护

- 状态：Done
- 范围：新增 Express 进程内速率限制和并发闸门，识别接口与普通业务接口使用不同限额；补充 `.env.example` 配置项。
- 追加：更新 `architecture.md`、`data_design.md`、`api_design.md`、`deployment.md` 和 `acceptance_checklist.md`，明确本地 Demo 与生产演进两级策略。
- 验证：后端 `npm run typecheck` 通过；`npm test` 在授权非沙箱环境通过 7 个测试文件、19 个测试；`npm run build` 通过。
- 下一步：如后续恢复线上部署，将进程内限流替换为 Redis/API Gateway 级共享限流，并把商品数据迁移到 PostgreSQL 或搜索服务。

### 2026-06-02：新增项目快速上手与评审技术指南

- 状态：Done
- 范围：新增 `docs/project_review_guide.md`，用于快速理解项目真实实现、模块划分、工程架构、AI 调度编排、Prompt 设计、隐私边界、当前限制和评审回答口径。
- 说明：明确将属性修正归入课题核心要求；真正的体验延伸包括检索放宽与解释、视觉/文本模型分离配置、AI 自动回退、本地配置持久化和可复现数据导入。
- 下一步：用户按指南准备答辩口径，并完成本机 Flutter 回归与演示视频录制。

### 2026-05-30：最终交付改为本地 Demo

- 状态：In Progress
- 范围：用户确认不再考虑线上部署，最终交付改为本地演示指南、演示视频、源码和评审材料。
- 追加：移除线上部署专项文件 `.dockerignore`、`backend/Dockerfile`、`render.yaml`；`docs/deployment.md` 改写为本地交付方案。
- 追加：`docs/user_action_checklist.md` 改为本机 Flutter 验证、本地端到端演示、可选真实 LLM 验证和演示视频录制清单。
- 追加：清理 README、演示手册、评审计划、架构说明、环境说明中的线上部署口径，统一为本地可复现 Demo。
- 追加：补齐 PDF 示例建议卡片中的“只看官方/旗舰店”“相似风格推荐”“筛选：颜色/品牌/尺码”；历史价格走势因无历史价格数据明确不实现。
- 下一步：等待用户本机执行 Flutter 验证命令并回传结果；Codex 可继续做文档审校、提交整理和后端轻量验证。

### 2026-05-29：评审材料收口，线上 Demo 路线已废弃

- 状态：Superseded by 2026-05-30
- 范围：根据 PDF 课题材料补齐评审映射、Demo 准备、个人项目分工、最小功能验证用例集和 AI Coding 总结。
- 追加：新增根目录 `README.md`、`docs/demo_cases.md`、`docs/project_roles.md`、`docs/ai_coding_summary.md`，并更新 `review_optimization_plan.md`、`acceptance_checklist.md`、`demo_runbook.md`。
- 追加：Flutter Web 后端地址支持 `--dart-define=API_BASE_URL=...`，该能力保留为本地非默认端口或后续扩展用途。
- 追加：修正后端 `npm start` 为 `node dist/src/index.js`。
- 追加：新增 `docs/review_architecture.md`、`docs/api_examples.md` 和 `docs/openapi.yaml`，用于 10 分钟设计讲解、评审快速理解接口和 OpenAPI/Swagger 导入。
- 说明：原线上部署路线已取消，后续不再要求部署平台账号、后端公网地址或 Flutter Web 线上地址。

### 2026-05-28：Amazon Electronics 数据集转换

- 状态：Review
- 范围：新增 `scripts/import_amazon_electronics.mjs`，将 `data/external/amazon_electronics/archive.zip` 解压后的 `electronics_product.csv` 转换为当前 `Product` Schema。
- 追加：默认导入 2500 条电子商品，补充手机 508 条、电脑 365 条、数码 1416 条、家电 211 条；`data/mock_products.json` 合并后总量为 3620 条。
- 追加：转换脚本将 INR 价格换算为本地演示人民币价格，保留商品图片、Amazon 链接、原始评分、评论数、原始价格等来源信息到 `attributes`，并用稳定哈希补齐平台、店铺类型和销量。
- 隐私与仓库：`data/external/` 和 `data/processed/` 继续被 `.gitignore` 排除；仅提交转换脚本与演示用 `data/mock_products.json`，不提交原始压缩包或中间结果。
- 验证：`node scripts/import_amazon_electronics.mjs` 通过；`npm run typecheck` 通过；`npm run build` 通过；`npm test` 在授权非沙箱环境通过 6 个测试文件、15 个测试。

### 2026-05-26：本地运行时配置与 LLM 双模式

- 状态：Review
- 范围：前端设置面板、后端 runtime 请求协议、OpenAI-compatible LLM Provider、结构化输出 Prompt、Mock/规则回退。
- 追加：Flutter 客户端使用 `shared_preferences` 本地持久化 LLM/dataSource 设置，主界面只展示模式摘要，敏感配置通过弹窗填写并在 Apply 后关闭。
- 追加：LLM 设置新增 `apiFormat`，当前支持 OpenAI-compatible、Volcengine Ark、Ollama native。
- 追加：MockDataSource 支持关键词归一化、同义词扩展和轻量模糊召回，适配 LLM 返回关键词与商品字段不完全一致的情况。
- 追加：SearchService 召回评分引擎已落地，商品搜索、视觉识别、属性修正、自然语言筛选和建议生成均改为统一检索服务，并返回 `search.strategy/relaxed/relaxedFields` 元信息。
- 验证：后端 typecheck/build/test 通过；用户本机 `flutter analyze` 通过。Flutter/Dart 工具链命令禁止由 Codex 直接运行，必须交由用户本机运行。

---

## 任务列表

| ID | 优先级 | 状态 | 任务 | 相关文档 | 验收要点 |
|----|--------|------|------|----------|----------|
| P0-001 | P0 | Done | 创建 `backend/` TypeScript Express 项目 | `tech_stack.md`, `api_design.md`, `project_structure.md` | 健康检查接口可启动；有 typecheck/test/build 脚本 |
| P0-002 | P0 | Done | 创建 `flutter_app/` Flutter 项目 | `flutter_setup.md`, `project_structure.md` | 用户本机 `flutter analyze` 多轮通过 |
| P0-003 | P0 | Done | 创建环境变量示例 | `tech_stack.md`, `deployment.md` | `.env.example` 无真实密钥，覆盖后端和 AI 配置 |
| P0-004 | P0 | Done | 建立 Mock 商品数据生成入口 | `data_design.md` | 可生成 JSON；数据格式与模型一致 |
| P1-001 | P0 | Done | 定义后端共享类型和 Schema | `data_design.md`, `api_design.md` | Product、ProductAttributes、FilterConditions、SuggestionCard 可校验 |
| P1-002 | P0 | Done | 实现 MockDataSource | `data_design.md` | 支持关键词、类目、品牌、价格、颜色、评分、店铺类型筛选 |
| P1-003 | P0 | Done | 实现识别 API Mock 闭环 | `api_design.md`, `ai_pipeline.md` | `POST /api/v1/product/recognize` 返回 attributes/products/stats |
| P1-004 | P0 | Done | 实现筛选解析 API | `api_design.md`, `prompt_design.md` | 常见中文价格、颜色、品牌、评分、店铺条件可解析 |
| P1-005 | P0 | Done | 实现建议生成 API | `api_design.md`, `functional_requirements.md` | 返回 3-5 个可执行建议卡片 |
| P2-001 | P0 | Done | Flutter 页面骨架和 API Client | `project_structure.md`, `api_design.md` | 首页、API Client、识别结果、商品列表、建议卡片已实现 |
| P2-002 | P0 | Done | Flutter 图片输入和识别调用 | `functional_requirements.md` | 图片选择/拍照、图片预览、base64 上传已实现 |
| P2-003 | P0 | Done | Flutter 商品列表和建议卡片 | `functional_requirements.md` | 建议卡片可点击触发排序、官方店筛选、高评分筛选 |
| P3-001 | P0 | Done | AI Provider 抽象与 Mock 降级 | `tech_stack.md`, `ai_pipeline.md` | 支持 AIProvider、MockAIProvider、LLM adapter 和健康检查降级信息 |
| P3-002 | P1 | Blocked | 火山引擎真实签名客户端 | `environment_setup.md`, `tech_stack.md` | 需要用户提供服务开通状态、模型端点和访问密钥 |
| P4-001 | P0 | Done | 自然语言筛选前后端联调 | `ai_pipeline.md`, `prompt_design.md` | 前端携带识别上下文，后端应用筛选并刷新商品与统计 |
| P5-001 | P0 | Done | 建议卡片策略引擎 | `ai_pipeline.md`, `api_design.md` | 支持低价、官方/旗舰店、相似风格、属性筛选、热销、高评分、跨平台比价候选 |
| P6-001 | P1 | Done | 跨平台比价统计 | `functional_requirements.md` | 后端 stats 返回平台数量、最低价、均价；Flutter 展示比价面板 |
| P6-002 | P1 | Done | 属性修正流程 | `functional_requirements.md`, `api_design.md` | 修正属性后重新检索商品并刷新建议与统计 |
| P6-005 | P1 | Review | SearchService 召回评分检索引擎 | `data_design.md`, `ai_pipeline.md` | 多字段召回、字段权重评分、硬过滤、匹配原因和逐级放宽策略已实现 |
| P7-001 | P1 | Done | Web/APK/后端交付文档 | `deployment.md`, `demo_runbook.md` | 最终改为本地演示交付；线上部署地址不再需要 |
| P7-002 | P1 | Done | 数据管理与并发保护专项 | `architecture.md`, `data_design.md`, `api_design.md`, `deployment.md` | 已实现进程内速率限制、并发闸门、请求体限制配置说明，并记录数据库/Redis/搜索服务演进方案 |
| P9-001 | P1 | Done | 生产级数据管理与分布式高并发能力 | `architecture.md`, `data_design.md`, `api_design.md`, `deployment.md` | Redis 分布式限流/并发保护、索引化商品目录和 PostgreSQL schema 已接入；后端 typecheck/build/test 通过 |
| P9-002 | P1 | Review | PostgreSQL 商品数据源接入 | `data_design.md`, `api_design.md`, `deployment.md` | 已实现 `PostgresDataSource`、Mock 数据导入脚本、环境默认和请求级数据源切换；已验证 PostgreSQL API 查询 |
| P8-001 | P1 | In Progress | 面向评审标准的最终优化 | `review_optimization_plan.md`, `development_plan.md`, `acceptance_checklist.md`, `demo_runbook.md` | 已建立评审映射、演示样例、个人分工、AI Coding 总结、架构/数据流图、API 示例和 OpenAPI；待本地 Demo 最终回归与演示视频记录 |

---

## 阻塞项

| ID | 阻塞内容 | 影响 | 解除条件 |
|----|----------|------|----------|
| B-001 | Codex 禁止直接运行 Flutter/Dart/Gradle/Chrome 工具链命令 | 避免 `flutter analyze`、`flutter run`、`flutter build`、`flutter pub get`、`dart format` 等命令卡住开发线程 | 用户本机运行 Flutter/Dart 验证命令并回传结果；Codex 只做 `git diff`、`rg`、`Get-Content` 等轻量检查 |
| B-002 | 火山引擎密钥、模型端点未配置 | 不能稳定调用真实 AI | 用户在客户端本地配置火山引擎 Ark key、Base URL 和 EP；或使用 Mock 模式完成主链路 |
| B-003 | 线上部署已取消 | 无需公网演示链接 | 已由 2026-05-30 决策解除，最终按本地 Demo、演示视频和文档交付 |

---

## 最近完成

| 日期 | 任务 | 验证 | 说明 |
|------|------|------|------|
| 2026-06-06 | PostgreSQL 商品数据源接入 | 后端 typecheck/test/build 通过；PostgreSQL API 查询通过 | 新增 `pg`、`PostgresDataSource`、`db:import:mock` 和数据源切换 |
| 2026-06-05 | 数据管理与并发保护专项 | 后端 typecheck/test/build 通过 | 新增速率限制、并发闸门、配置项和生产演进文档 |
| 2026-05-30 | 最终交付改为本地 Demo | 文档检查 | 清理线上部署路线，更新待办清单、交付方案、演示手册和评审口径 |
| 2026-05-29 | Phase 8 评审材料收口 | 后端 typecheck/build/test 通过；production health smoke test 通过 | 新增 README、演示用例、OpenAPI、架构讲解、项目分工和 AI Coding 总结 |
| 2026-05-28 | Amazon Electronics 数据集导入 | 后端 typecheck/build/test 通过；Product Schema 校验 3620 条通过 | 扩充手机、电脑、数码、家电演示商品 |
| 2026-05-26 | SearchService 召回评分引擎 | 后端测试与用户本机 Flutter analyze 通过 | 统一商品检索、识别、筛选、修正和建议链路 |
| 2026-05-24 | P6-002 属性修正流程 | 后端 typecheck/build/smoke test 与用户本机 `flutter analyze` 通过 | 修正属性后重新检索商品并刷新建议与统计 |
| 2026-05-25 | Android APK 构建验证 | 用户本机 `flutter build apk --release` 通过 | 产物为 `flutter_app\build\app\outputs\flutter-apk\app-release.apk` |
| 2026-05-25 | Flutter Web 构建验证 | 用户本机 `flutter build web --release` 通过 | 产物为 `flutter_app\build\web` |

---

## 下一步建议

1. 用户本机执行 `flutter analyze` 与 `flutter build web --release`，并回传结果。
2. 按 `docs/demo_cases.md` 完成本地端到端手工演示。
3. 录制 3-5 分钟演示视频。
4. 若要展示真实 AI，在客户端本地配置火山引擎 Ark key、Base URL 和 EP；否则使用 Mock 模式完成主链路。
5. Codex 可继续做文档审校、提交前差异检查、后端轻量测试和最终材料整理。
