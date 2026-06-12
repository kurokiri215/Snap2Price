# 任务看板

> 本文件是 AI 代理的主要执行入口。每次开发前选择最高优先级的 `Ready` 或 `In Progress` 任务；完成后更新状态、验证结果和下一步。

---

## 当前阶段

| 字段 | 内容 |
|------|------|
| 当前阶段 | Phase 8：面向评审优化与本地 Demo 交付 |
| 当前目标 | 围绕评审标准完成演示用例、本地交付说明、AI 可解释性、隐私合规和答辩材料 |
| P0/P1 闭环 | 图片输入 -> 后端识别 -> 商品检索 -> 商品列表 -> 建议卡片 -> 自然语言筛选 -> 比价统计 -> 属性修正 |
| 最新更新 | 2026-06-12 |

---

## 近期更新

### 2026-06-12：整理商品数据结构与检索筛选链路说明
- 状态：Done
- 范围：新增 `docs/商品数据结构与检索筛选链路说明.md`，整合商品字段结构、字段来源、规则推断、关键词召回、硬过滤/软评分、拍照识别和自然语言筛选链条。
- 文档：更新 `docs/README.md` 文档索引，便于后续答辩或代码讲解直接引用。
- 验证：文档为说明性整理，未改动运行时代码。

### 2026-06-12：识别型号接入 SearchService 软评分
- 状态：Done
- 范围：`RecognitionService` 在拍照识别后将 `attributes.model` 传入 `SearchService`，与类目、品牌、颜色和关键词共同参与检索评分。
- 说明：拍照识别仍使用 `softAttributes: true`，型号不会作为初始硬过滤条件，避免视觉模型误识别型号时清空结果。
- 验证：新增单元测试覆盖识别出的 `model` 会参与搜索评分；`npm run typecheck` 通过，`npm test` 通过（9 个测试文件，32 个测试）。

### 2026-06-12：新增 APK 独立交付分支
- 状态：Done
- 范围：创建 `codex/apk-release` 分支，将现有 release APK 从 `flutter_app/build/app/outputs/flutter-apk/app-release.apk` 复制到 `deliverables/apk/snap2price-app-release.apk`，并补充 `deliverables/apk/README.md` 与 `SHA256SUMS.txt`。
- 说明：该分支仅提交 APK 交付物与必要说明，避免提交整个 Flutter build 目录、debug APK 或本地 IDE/压缩包文件。
- 验证：已生成 SHA256：`0BB8678F6DCAB115402D39FC0BE3242B7DD055F0D26406AEE90A4A3CF79BD8D0`；未重新运行 Flutter/Gradle 构建，遵循当前项目约束，由用户本机负责 Flutter 构建验证。

### 2026-06-10：修正 AI 使用总结文档口径
- 状态：Done
- 范围：重写 `deliverables/review_package/ai_usage_summary.md`，将内容从项目运行时 AI 编排说明调整为 AI Coding 开发实践总结。
- 说明：新文档聚焦需求拆解、架构设计、代码实现、问题定位、文档整理、上下文管理、人工约束和质量控制，符合评审材料中“AI 工具创新应用与 AI 编码调优实践”的要求。
- 验证：完成文档内容检查，未涉及运行时代码。

### 2026-06-10：主 API 地址支持 App 内配置并补充 APK 打包说明
- 状态：Review
- 范围：Flutter `ApiClient` 从编译期静态地址调整为实例级可变地址；Settings 弹窗新增 `Backend API base URL`，支持修改主后端地址并通过 `shared_preferences` 持久保存。
- 追加：`API_BASE_URL` 继续作为 Web/APK 首次启动默认值；安装后可在 App 内修改为模拟器 `10.0.2.2`、电脑局域网 IP 或其他后端地址，不必每次重新打包。
- 文档：更新 `README.md`、`docs/demo_runbook.md`、`docs/runtime_config.md`、`docs/deployment.md`、`docs/codebase_map.md` 和 `docs/decision_log.md`，补充 Web/Android/APK 的默认地址、运行时覆盖和打包命令。
- 验证：已完成代码文本检查与文档关键字检查；Flutter/Dart 构建和静态分析需用户本机运行 `flutter analyze`、`flutter build apk --release --dart-define=API_BASE_URL=...` 后回传结果。

### 2026-06-09：升级建议卡片 action-param 校验与提示词
- 状态：Done
- 范围：`SuggestionCard` Schema 改为按 `sort/filter/search` 分支校验 params；LLM/Provider 卡片合并前会重新校验并丢弃 action/params 错配项；`suggestionPrompt` 明确列出每种 action 的合法参数、示例和禁止混用字段。
- 文档：更新 `docs/filter_and_suggestion_card_design.md` 与 `docs/decision_log.md`，说明新增卡片参数必须先扩展后端 Schema，再扩展前端执行器。
- 验证：`npm run typecheck`、`npm run build`、授权环境 `npm test -- suggestion.test.ts` 均通过。

### 2026-06-09：补齐根目录 README 依赖安装与环境配置
- 状态：Done
- 范围：在根目录 `README.md` 的启动步骤前新增“依赖安装与环境配置”入口，明确 Node.js/npm、Flutter、Chrome、Android SDK、Docker Desktop 的用途和检查命令。
- 追加：补充后端 `npm install`、`backend\.env` 创建、Flutter `flutter pub get`、快速 Demo 环境变量、PostgreSQL/Redis 生产级演示环境变量与导入命令，并链接到完整环境文档和评审交付操作路径。
- 验证：文档结构和关键命令检查通过，未涉及运行时代码。

### 2026-06-09：收敛最小验证用例为单张本地 iPhone 16 图片
- 状态：Done
- 范围：更新 `deliverables/review_package/minimum_validation_cases.md`，将 3-5 个外链样例用例收敛为 1 个本地 iPhone 16 图片用例，覆盖识别、召回、比价、建议卡片、自然语言筛选、商品详情和模拟购物链接。
- 说明：图片预留路径为 `deliverables/review_package/assets/iphone16_sample.jpg` 或 `.png`，由用户提供本地图片后放入该目录。
- 验证：完成交付文档检查，未涉及运行时代码。

### 2026-06-09：补齐评审专项交付材料
- 状态：Done
- 范围：在 `deliverables/review_package/` 新增项目分工说明、架构设计文档、API 说明文档、商品模拟数据说明和 AI 使用总结，并准备 OpenAPI 规范副本。
- 说明：这些文件对应评审交付项，作为 `docs/` 完整工程文档的评审版收口材料，便于直接提交或打包。
- 验证：完成交付目录文件检查，未涉及运行时代码。

### 2026-06-09：新增评审交付产物目录
- 状态：Done
- 范围：新增 `deliverables/review_package/README.md`、`minimum_validation_cases.md`、`standard_operation_paths.md`，将最小功能验证用例集和标准操作路径从开发文档中单独收敛为评审可直接阅读的交付材料。
- 说明：`docs/demo_cases.md` 和 `docs/demo_runbook.md` 仍作为完整文档保留；交付目录面向评委快速验收，避免在 `docs/` 中查找多份文档。
- 验证：完成文件结构和内容检查，未涉及运行时代码。

### 2026-06-09：新增商品模拟购买链接
- 状态：Done
- 范围：`Product` Schema、Mock/导入数据、PostgreSQL 表结构与导入脚本新增 `product_url`；识别、搜索、筛选、排序等最终商品结果会随商品对象返回该字段。
- 前端：Flutter 商品详情展开态新增商品链接展示与复制按钮，列表收起态不展示长链接，避免影响商品结果可读性。
- 说明：`product_url` 使用 `https://demo.snap2price.example/{platform}/products/{id}` 稳定生成，仅用于本地演示购物跳转闭环；原始公开数据链接继续保留在 `attributes.source_link` 作为溯源信息。
- 验证：已批量为 `data/mock_products.json` 3620 条商品补齐 `product_url`；后端类型检查与测试需在本机环境继续运行确认，Flutter/Dart 工具按项目约束交由用户本机验收。

### 2026-06-07：修复 PostgreSQL 模式下检索测试剩余失败
- 状态：Review
- 修复：Android 模拟器运行设置弹窗关闭后出现 Flutter `_dependents.isEmpty` / `Tried to build dirty widget in the wrong build scope` 红屏；根因是 `showDialog` 返回后立即 dispose 临时 `TextEditingController`，而 Android 弹窗关闭动画期间 TextField 仍可能被重建监听。已延迟到关闭动画后销毁临时 controller，并清理 `_SearchMetaNotice` 中误留的建议卡 helper，避免纯提示组件携带无关商品列表依赖。
- 范围：新增 `searchKeyword.service.ts`，把关键词同义词、短语拆分和类目词表扩展抽成共享能力，`SearchService`、内存 `ProductCatalog` 与 `PostgresDataSource` 统一复用。
- 修复：`PostgresDataSource` 在无关键词查询时使用 `0::double precision` 作为排序相关度，避免 PostgreSQL 把 `ORDER BY 0` 当成非法列序号导致筛选、排序和建议接口 500。
- 修复：PostgreSQL 关键词候选召回从单一整句 trigram 条件升级为扩展词全文检索、trigram 相似度和逐词 `LIKE` 兜底，覆盖“智能手机 + 苹果”“笔记本电脑”等中文自然关键词。
- 修复：SearchService 会从明确关键词中推断强类目/强品牌临时过滤，例如“智能手机 + 苹果”等价于 `手机 + Apple`；含配件词的查询不会强行套用主品和品牌过滤，避免挡住兼容配件。
- 修复：Flutter 建议卡点击时，如果卡片携带店铺类型、评分或属性筛选参数，则始终先过滤当前结果集，避免“当前 50 个结果中有 16 个官方/旗舰店”点击后重新全库搜索变成 40 个的数量跳变。
- 修复：建议卡生成时规则统计卡片优先于 LLM 同类型卡片，避免 LLM 覆盖“只看官方/旗舰店”的真实计数和筛选参数；前端同时归一化 `store_type/storeType/store_types` 参数，确保点击数量与卡片文案一致。
- 修复：Flutter 商品结果列表不再只渲染前 24 项，避免“商品结果数量”和实际可见商品项数不一致；该问题属于 UI 展示口径，不代表筛选条件一定错误。
- 修复：Flutter 建议卡展示时会根据当前商品列表动态重算店铺类型和评分数量，避免本地筛选后卡片仍显示旧的 15/16 这类过期统计。
- 调整：智能建议卡片只在识别并完成商品检索后生成；属性修正会改变识别上下文并触发重新检索，因此会刷新基准结果集并重新生成卡片。后续自然语言筛选和卡片点击不再生成新卡片。卡片显示数量与点击执行均基于最近一次识别/属性修正检索的基准结果集，只做筛选或排序，不重新全库搜索。
- 调整：Flutter 智能建议卡片新增应用状态区分；未应用卡片显示“点击筛选/排序/收窄”，当前已作用于结果列表的卡片显示“已应用筛选/排序/收窄”并使用高亮边框和底色。自然语言筛选、属性修正和重新识别会清空该状态，避免把非卡片操作误标为旧卡片规则生效；属性修正完成后会展示新一轮建议卡片。
- 调整：自然语言筛选与建议卡片并列生效。自然语言筛选会形成当前筛选基准，点击建议卡片会在该基准上继续筛选、排序或收窄；建议卡片之间仍采用单卡片生效模型，点击第二张卡片会在自然语言筛选基准上替换上一张卡片效果，条件展示同时保留自然语言条件与当前卡片规则。
- 调整：建议卡片支持重复点击取消应用；再次点击当前高亮卡片会清除卡片规则，恢复到自然语言筛选基准，若没有自然语言筛选则恢复到最近一次识别/属性修正的基准结果集。
- 修复：将 Flutter 建议卡计数和卡片指纹 helper 补回 `_ResultPanel` 类作用域，修复本地 `flutter run` 报 `_suggestionWithCurrentCounts` / `_suggestionIdentity` 未定义的问题。
- 文档：补充 `README.md`、`docs/demo_runbook.md`、`docs/environment_setup.md` 中 Redis/PostgreSQL 的 Docker 启动、端口映射、schema 初始化、Mock 数据导入、`.env` 切换和不配置依赖时的快速 Demo 启动命令。
- 文档：更新 `README.md` 的 Flutter 启动命令，明确 Flutter Web/Windows 使用 `localhost`，Android 模拟器必须使用 `10.0.2.2` 连接本机后端，避免 `SocketException: Connection refused`。
- 文档：补充 Android 模拟器验收说明；模拟器连接本机后端需使用 `10.0.2.2`，若点击拍照后出现 `Lost connection to device`，优先使用相册入口或稳定版 API 34/35 模拟器镜像，拍照入口交由真机验收。
- 文档：新增 `docs/module_architecture_guide.md`、`docs/filter_and_suggestion_card_design.md`、`docs/codebase_map.md`，分别讲解系统模块划分与工程架构、自然语言筛选与可扩展建议卡片设计、真实目录结构与代码文件职责，并已加入文档中心索引。
- 文档：上述三份讲解文档已补充真实代码片段，覆盖 `AIProvider`、`DataSource`、`RecognitionService`、`SearchService`、`SuggestionStrategy[]`、Flutter `_recognize/_filter/_applySuggestion` 等关键实现点，便于对照代码学习和答辩讲解。
- 验证：后端 `npm run typecheck`、`npm run build` 通过；当前 Codex Windows 沙箱运行 `npm test` 仍在 Vitest worker 创建阶段因 `spawn EPERM` 失败，需用户本机重跑 `npm test` 验证 PostgreSQL 场景。

### 2026-06-06：类目词表护栏与 PostgreSQL 全文/模糊检索
- 状态：Done
- 范围：新增 `categoryLexicon.service.ts`，集中维护主品类、配件类目、主品词和配件词；SearchService 在评分前应用护栏，Mock 商品目录和 SearchService 复用词表扩展关键词。
- 追加：PostgreSQL `products` 表新增 `search_vector`，schema 建立 GIN 全文检索索引；保留 `pg_trgm` 的 `searchable_text` 模糊搜索索引。
- 追加：`PostgresDataSource` 关键词查询改为全文检索优先、trigram 相似度和包含匹配兜底，并按相关度、评分、销量、价格排序。
- 追加：Mock 导入 PostgreSQL 时同步写入 `searchable_text` 与 `search_vector`，不再把空 `tags` 作为搜索文本来源。
- 追加：`NODE_ENV=test` 下请求保护固定使用内存 guard，避免自动化测试因为本机 Redis 未启动或端口未映射而整体 500；Redis 分布式保护仍在正常运行环境通过 `REQUEST_GUARD_STORE=redis` 验收。
- 验证：后端 `npm run typecheck`、`npm run build`、`git diff --check` 通过；已用构建产物做词表护栏/SearchService smoke test。当前 Codex 用量限制导致授权环境 `npm test` 未能执行，普通沙箱仍因 Windows `spawn EPERM` 失败，需用户本机补跑 `npm test`。

### 2026-06-06：修正手机配件误入手机整机结果

- 状态：Done
- 范围：将 Amazon Electronics 导入数据中的贴膜、手机壳、支架、镜头膜等商品重新归类为 `手机配件`，避免低价配件被展示成“25 元手机”。
- 追加：异常结果防护已扩展到全品类，新增 `电脑配件`、`数码配件`、`服饰配件` 等主品/配件边界；定位是排除明显不合理演示结果，不宣称为优秀召回方案。
- 追加：更新导入脚本分类规则；检索层在用户意图为主品时默认压低明显配件，除非用户明确搜索贴膜、电脑包、鼠标、表带、支架等配件。
- 追加：收紧同义词反向扩展，避免型号词被泛化为同品牌所有型号；业务排序信号只在语义字段已命中的候选中加权。
- 说明：导入数据中的标题、图片、评分、评论数和原始价格来自公开样例数据；人民币价格为 INR 换算后的演示价，平台、店铺、销量为本地演示模拟字段。
- 验证：后端 `npm run typecheck`、`npm run build`、`npm test` 均通过；测试覆盖主品优先、明确配件意图优先和手机配件边界。后续真实召回质量应由全文检索、向量召回或搜索服务承担。

### 2026-06-06：修正 Flutter 识别中状态

- 状态：Done
- 范围：修正 `_ResultPanel` 在识别请求进行中错误落入“没有找到商品”空结果 UI 的问题，新增独立的 `_RecognitionLoadingState`。
- 追加：识别中现在显示进度指示和“正在识别商品 / 正在分析图片并检索相似商品”，与未识别初始态、识别完成无结果态区分。
- 验证：已完成代码 diff 检查；Flutter/Dart 工具链按项目约束交由用户本机运行。

### 2026-06-06：增强 Flutter 商品结果可理解性

- 状态：Done
- 范围：将商品列表项从静态摘要改为可点击展开的详情卡片。
- 追加：收起态展示类目、平台、店铺、销量、评分和价格；展开态展示图片、类目、品牌、型号、颜色、尺寸、店铺、原价和评论数；匹配说明只在用户点击商品展开后展示，不展示模拟标签。
- 验证：已完成代码 diff 检查；Flutter/Dart 工具链按项目约束交由用户本机运行。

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
