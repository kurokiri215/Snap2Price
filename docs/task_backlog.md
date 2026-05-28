# 任务看板

## 2026-05-28 更新：Amazon Electronics 数据集转换

- 状态：Review
- 范围：新增 `scripts/import_amazon_electronics.mjs`，将 `data/external/amazon_electronics/archive.zip` 解压后的 `electronics_product.csv` 转换为当前 `Product` Schema。
- 追加：默认导入 2500 条电子商品，补充手机 508 条、电脑 365 条、数码 1416 条、家电 211 条；`data/mock_products.json` 合并后总量为 3620 条。
- 追加：转换脚本将 INR 价格换算为本地演示人民币价格，保留商品图片、Amazon 链接、原始评分、评论数、原始价格等来源信息到 `attributes`，并用稳定哈希补齐平台、店铺类型和销量。
- 隐私与仓库：`data/external/` 和 `data/processed/` 继续被 `.gitignore` 排除；仅提交转换脚本与演示用 `data/mock_products.json`，不提交原始压缩包或中间结果。
- 验证：`node scripts/import_amazon_electronics.mjs` 通过；`npm run typecheck` 通过；`npm run build` 通过；`npm test` 在沙箱内因 Vitest 子进程 `spawn EPERM` 失败，已在授权的非沙箱执行中通过 6 个测试文件、15 个测试；`Product` Schema 校验 3620 条通过；`git diff --check` 仅有 CRLF 提示。
- 下一步：选择几张手机/电脑样例图片做本地演示验收，并验证真实视觉 LLM 输出能通过 SearchService 召回新电子商品。

## 2026-05-26 更新：本地运行时配置与 LLM 双模式

- 状态：Review
- 范围：前端设置面板、后端 runtime 请求协议、OpenAI-compatible LLM Provider、结构化输出 Prompt、Mock/规则回退。
- 追加：Flutter 客户端使用 `shared_preferences` 本地持久化 LLM/dataSource 设置，主界面只展示模式摘要，敏感配置通过弹窗填写并在 Apply 后关闭；LLM 设置新增 `apiFormat`，当前支持 OpenAI-compatible、Volcengine Ark、Ollama native。
- 追加：MockDataSource 支持关键词归一化、同义词扩展和轻量模糊召回，适配 LLM 返回关键词与 Mock 数据标签不完全一致的情况。
- 追加：新增 Kaggle 电商数据集导入脚本，已将 1000 条外部商品合并到 `data/mock_products.json`，当前总量 1120 条。
- 追加：`SearchService` 召回评分引擎已落地，商品搜索、视觉识别、属性修正、自然语言筛选和建议生成均改为走统一检索服务，并返回 `search.strategy/relaxed/relaxedFields` 元信息。
- 验证：`backend` 已通过 `npm run typecheck`、`npm run build`、Node smoke test；用户本机 `npm test` 已通过；用户本机 `flutter analyze` 已通过。Flutter/Dart 工具链命令禁止由 Codex 直接执行，必须交由用户本机运行。
- 追加：Flutter 商品列表已接入 `search.strategy/relaxed/relaxedFields`，可展示完整匹配或检索放宽提示。
- 追加：修复旧本地 `apiFormat` 配置值导致识别请求返回 `Invalid request parameters` 的问题；前端和后端均兼容 `doubao`、`ark`、`volcengine`、`豆包`、`方舟` 等旧值并归一化为 `volcengine-ark`。
- 下一步：用户本机运行 Flutter 静态分析/本地 Web 演示；继续用真实视觉 LLM 图片验证识别属性与 SearchService 召回效果。

> 本文件是 AI 代理的主要执行入口。每次开发前选择最高优先级的 `Ready` 或 `In Progress` 任务；完成后更新状态、验证结果和下一步。

---

## 当前阶段

| 字段 | 内容 |
|------|------|
| 当前阶段 | Phase 6：Mock 演示闭环完善 |
| 当前目标 | 已打通图片输入、Mock 识别、商品检索、建议卡片、自然语言筛选、跨平台比价和属性修正 |
| P0/P1 闭环 | 图片输入 -> 后端识别 -> 商品检索 -> 商品列表 -> 建议卡片 -> 自然语言筛选 -> 比价统计 -> 属性修正 |
| 最近更新 | 2026-05-25 |

---

## 任务列表

| ID | 优先级 | 状态 | 任务 | 相关文档 | 验收要点 |
|----|--------|------|------|----------|----------|
| P0-001 | P0 | Done | 创建 `backend/` TypeScript Express 项目 | `tech_stack.md`、`api_design.md`、`project_structure.md` | 健康检查接口可启动；有 typecheck/test/build 脚本 |
| P0-002 | P0 | Done | 创建 `flutter_app/` Flutter 项目 | `flutter_setup.md`、`project_structure.md` | 用户本机 `flutter analyze` 多轮通过 |
| P0-003 | P0 | Done | 创建环境变量示例 | `tech_stack.md`、`deployment.md` | `.env.example` 无真实密钥，覆盖后端和 AI 配置 |
| P0-004 | P0 | Done | 建立 Mock 商品数据生成入口 | `data_design.md` | 可生成 JSON；数据格式与模型一致 |
| P1-001 | P0 | Done | 定义后端共享类型和 Schema | `data_design.md`、`api_design.md` | Product、ProductAttributes、FilterConditions、SuggestionCard 可校验 |
| P1-002 | P0 | Done | 实现 MockDataSource | `data_design.md` | 支持关键词、类目、品牌、价格、颜色、评分、店铺类型筛选 |
| P1-003 | P0 | Done | 实现识别 API Mock 闭环 | `api_design.md`、`ai_pipeline.md` | `POST /api/v1/product/recognize` 返回 attributes/products/stats |
| P1-004 | P0 | Done | 实现筛选解析 API Mock/规则解析 | `api_design.md`、`prompt_design.md` | 常见中文价格、颜色、品牌、评分、店铺条件可解析 |
| P1-005 | P0 | Done | 实现建议生成 API | `api_design.md`、`functional_requirements.md` | 返回 3-5 张可执行建议卡片 |
| P2-001 | P0 | Done | Flutter 页面骨架和 API Client | `project_structure.md`、`api_design.md` | 首屏、API Client、识别结果、商品列表、建议卡片已实现 |
| P2-002 | P0 | Done | Flutter 图片输入和识别调用 | `functional_requirements.md` | 图片选择/拍照、图片预览、base64 上传已实现 |
| P2-003 | P0 | Done | Flutter 商品列表和建议卡片 | `functional_requirements.md` | 建议卡片可点击触发排序、官方店筛选、高评分筛选 |
| P3-001 | P0 | Done | AI Provider 抽象与 Mock 降级 | `tech_stack.md`、`ai_pipeline.md` | 已新增 AIProvider、MockAIProvider、VolcengineProvider 占位和健康检查降级信息 |
| P3-002 | P1 | Blocked | 火山引擎真实签名客户端 | `environment_setup.md`、`tech_stack.md` | 需要用户提供火山引擎模型端点、访问密钥和服务开通状态 |
| P4-001 | P0 | Done | 自然语言筛选前后端联调 | `ai_pipeline.md`、`prompt_design.md` | 前端携带识别上下文，后端应用价格、颜色、品牌、评分、店铺类型筛选 |
| P5-001 | P0 | Done | 建议卡片策略引擎 | `ai_pipeline.md`、`api_design.md` | 后端建议生成改为策略列表，支持低价、官方店、热销、高评分、跨平台比价候选 |
| P6-001 | P1 | Done | 跨平台比价统计 | `functional_requirements.md` | 后端 stats 返回各平台数量、最低价、均价；Flutter 展示比价面板 |
| P6-002 | P1 | Done | 属性修正流程 | `functional_requirements.md`、`api_design.md` | 修正属性后重新检索商品并刷新建议与统计 |
| P6-005 | P1 | Review | SearchService 召回评分检索引擎 | `data_design.md`、`ai_pipeline.md` | 已实现多字段召回、字段权重评分、硬过滤、匹配原因、逐级放宽策略和 Flutter 放宽提示；后端 `npm test` 与用户本机 `flutter analyze` 已通过 |
| P7-001 | P1 | Done | Web/APK/后端交付文档 | `deployment.md`、`demo_runbook.md` | Web 与 APK release 构建均已通过；线上部署地址待确认 |

---

## 阻塞项

| ID | 阻塞内容 | 影响 | 解除条件 |
|----|----------|------|----------|
| B-001 | Codex 禁止直接运行 Flutter/Dart 工具链命令 | 避免 `flutter analyze`、`flutter run`、`flutter build`、`flutter pub get`、`dart format` 等命令卡住开发线程 | 用户本机运行 Flutter/Dart 验证命令并回传结果；Codex 只做 `git diff`、`rg`、`Get-Content` 等轻量检查 |
| B-002 | 火山引擎密钥、模型端点未配置 | 不能调用真实 AI | 用户提供火山引擎服务开通状态、模型端点和环境变量 |
| B-003 | 线上部署地址尚未确认 | 不能提供公网演示链接 | 选择 Web 和后端部署平台，并配置线上 API 地址 |

---

## 最近完成

| 日期 | 任务 | 验证 | 说明 |
|------|------|------|------|
| 2026-05-24 | P6-002 属性修正流程 | `npm run typecheck`、`npm run build`、Node smoke test、用户本机 `flutter analyze` 通过 | 识别属性支持点击修正，修正后重新检索商品并刷新建议与统计 |
| 2026-05-25 | Android APK 构建验证 | 用户本机 `flutter build apk --release` 通过 | 产物为 `flutter_app\build\app\outputs\flutter-apk\app-release.apk`；已配置 Gradle/Maven 国内镜像和 Kotlin 增量编译规避 |
| 2026-05-25 | Flutter Web 构建验证 | 用户本机 `flutter build web --release` 通过 | 产物为 `flutter_app\build\web` |
| 2026-05-24 | P7-001 交付文档收尾 | 文档检查通过 | 新增 `docs/demo_runbook.md`，整理任务状态、验收清单和部署说明 |
| 2026-05-24 | P6-001 跨平台比价统计 | `npm run typecheck`、`npm run build`、Node smoke test、用户本机 `flutter analyze` 通过 | 后端新增平台统计，Flutter 展示最低价、均价、商品数和平台价差 |
| 2026-05-24 | P3-001 AI Provider 抽象 | `npm run typecheck`、`npm run build`、Node smoke test 通过 | 识别服务改为依赖 AIProvider；无密钥时保持 Mock 降级 |
| 2026-05-24 | P5-001 建议卡片策略引擎 | `npm run typecheck`、`npm run build`、Node smoke test、用户本机 `flutter analyze` 通过 | 后端建议生成拆分为独立策略，并新增高评分与跨平台候选 |
| 2026-05-24 | P4-001 自然语言筛选联调 | `npm run typecheck`、`npm run build`、Node smoke test、用户本机 `flutter analyze` 通过 | 筛选请求携带识别上下文；后端搜索支持评分和店铺类型条件 |
| 2026-05-24 | P2-003 Flutter 建议卡片联动 | `dart format`、用户本机 `flutter analyze` 通过 | 建议卡片可点击触发后端排序或本地筛选 |
| 2026-05-24 | P2-002 Flutter 图片输入 | `dart format`、用户本机 `flutter analyze` 通过 | 替换文本框为选择图片/拍照入口 |
| 2026-05-24 | 后端商品排序 API | `npm run typecheck`、`npm run build`、Node smoke test 通过 | 新增 `POST /api/v1/product/sort` |
| 2026-05-23 | 后端 Mock P0 闭环 | `npm run typecheck`、`npm test` 通过 | 新增识别、搜索、筛选解析、建议卡片接口 |

---

## 下一步建议

1. 按 `docs/demo_runbook.md` 启动后端和 Flutter Web，完成一次端到端手工演示。
2. 使用 `flutter_app\build\web` 做 Web 部署验证。
3. 使用 `flutter_app\build\app\outputs\flutter-apk\app-release.apk` 做 Android 真机安装验证。
4. 若要接入真实 AI，先补齐火山引擎密钥、模型端点和签名客户端实现。
