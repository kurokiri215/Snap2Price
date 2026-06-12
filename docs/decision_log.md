# 决策记录

## 2026-06-12：补充商品数据与检索筛选链路中文说明文档
**状态**：Accepted

**背景**：当前商品字段来源、规则推断、关键词召回、硬过滤与软评分逻辑分散在数据设计文档、导入脚本和后端服务代码中，不利于答辩说明和后续维护。

**决策**：
- 新增 `docs/商品数据结构与检索筛选链路说明.md`。
- 文档集中说明 `category`、`brand`、`model`、`color`、`keywords` 的来源和使用方式。
- 将导入脚本中的规则推断逻辑、SearchService 检索顺序、自然语言筛选链条和 PostgreSQL/Mock 数据源边界整理为中文说明。

**影响**：
- 后续讲解商品检索实现时可直接引用该文档。
- 不改变运行时代码，只补齐项目文档可解释性。

---

## 2026-06-12：拍照识别链路将型号作为软评分信号传入检索
**状态**：Accepted

**背景**：`ProductAttributes` 已包含 `model` 字段，但拍照识别后的检索参数只传入了关键词、类目、品牌和颜色，导致视觉模型识别出的型号无法影响商品排序。

**决策**：
- `RecognitionService` 将 `attributes.model` 传入 `SearchService`。
- 拍照识别仍使用 `softAttributes: true`，因此型号只作为相关性评分信号，不作为初始硬过滤条件。
- 保留自然语言筛选、商品搜索和属性修正中的显式型号硬过滤能力。

**影响**：
- 识别到 `iPhone 15`、`MacBook Air` 等型号时，同型号商品会获得更高相关性排序。
- 视觉模型型号误识别时，不会因为硬过滤直接清空结果。
- 新增测试覆盖识别型号参与搜索评分。

---

## 2026-06-12：APK 交付物使用独立分支收口
**状态**：Accepted

**背景**：Android APK 属于二进制交付物，体积较大且来自 Flutter build 输出。直接把整个 `flutter_app/build/` 提交到主开发分支会引入大量生成文件，也容易混入 debug APK、本地缓存或与源码无关的构建产物。

**决策**：
- 创建 `codex/apk-release` 作为 APK 专用交付分支。
- 仅提交 `deliverables/apk/snap2price-app-release.apk`、`README.md` 和 `SHA256SUMS.txt`。
- 保持 `flutter_app/build/` 作为本地生成目录，不纳入源码主分支交付范围。
- 若后续需要 GitHub Release，可直接使用该分支中的 APK 文件作为 release asset。

**影响**：
- 评审可直接从专用分支下载 APK，同时主分支继续保持源码与文档为主。
- SHA256 校验值可用于确认 APK 未在传输过程中被替换或损坏。
- Codex 未重新运行 Flutter/Gradle 构建命令，仍按项目约束由用户本机负责 Flutter 构建验证。

---

## 2026-06-10：主后端 API 地址支持运行时配置
**状态**：Accepted

**背景**：Android APK 需要连接本地后端。模拟器应使用 `10.0.2.2`，真机应使用电脑局域网 IP，而局域网 IP 可能变化。如果后端地址只能通过 `--dart-define=API_BASE_URL` 在构建时写入，每次地址变化都需要重新打包，不利于评审现场演示。

**决策**：
- `API_BASE_URL` 继续作为 Flutter Web/Android 首次启动默认主后端地址。
- Flutter Settings 弹窗新增 `Backend API base URL`，用户可在 App 内修改主后端地址并通过 `shared_preferences` 持久保存。
- `ApiClient` 从静态常量地址改为实例级可变地址，并对末尾 `/` 做归一化。
- 主后端地址只在 Flutter 客户端本地使用，不随后端 `runtime` 请求体发送；LLM `baseUrl` 仍由 `runtime.vision/text` 传给后端。

**影响**：
- APK 可以先按模拟器或真机写入默认地址，安装后若电脑 IP 或端口变化，可直接在 App 内修改，无需重新打包。
- 文档中的 Web、Android 模拟器、Android APK 构建命令统一说明默认地址与运行时覆盖关系。

---

## 2026-06-09：商品结果新增顶层模拟购买链接
**状态**：Accepted

**背景**：识图购物助手需要在“识别 -> 检索 -> 决策”后提供商品购买入口。原始导入数据中有些来源链接只存放在 `attributes.source_link`，但它属于数据溯源，不适合作为统一前端业务字段。

**决策**：
- `Product` Schema 新增顶层 `product_url` 字段，识别、搜索、筛选、排序等最终商品结果都随商品对象返回。
- Mock 数据和导入脚本统一生成 `https://demo.snap2price.example/{platform}/products/{id}` 格式的稳定模拟 URL。
- PostgreSQL `products` 表新增 `product_url` 列；旧库可通过重新执行 schema 和导入脚本补齐。
- 前端只在商品详情展开态展示并支持复制链接，避免长 URL 影响列表可读性。

**影响**：
- 本地 Demo 能完整表达识物后进入购物链接的业务闭环。
- 不新增爬虫或真实交易 API 依赖；原始公开数据链接继续保留在 `attributes.source_link` 中用于解释数据来源。

---

## 2026-06-07：共享关键词扩展并修复 PostgreSQL 候选召回

**状态**：Accepted

**背景**：用户本机 PostgreSQL 模式下 `npm test` 已经不再出现 Redis 连接失败，但仍有筛选、建议和部分商品检索用例失败。定位后发现，一类失败来自无关键词查询时 PostgreSQL 将 `ORDER BY 0` 解析为非法列序号；另一类失败来自 PostgreSQL 候选召回没有复用服务层的中文同义词和类目词表扩展，导致 mock 模式能召回的自然关键词在 PostgreSQL 模式下为空。

**决策**：
- 新增 `searchKeyword.service.ts`，集中维护关键词扩展能力，并复用 `categoryLexicon.service.ts` 的类目词表扩展。
- `SearchService`、内存 `ProductCatalog` 与 `PostgresDataSource` 统一调用共享关键词扩展，避免 mock 与 PostgreSQL 模式召回语义漂移。
- `PostgresDataSource` 无关键词查询时使用 `0::double precision` 作为相关度排序表达式，避免 PostgreSQL 把数字常量当成列序号。
- PostgreSQL 关键词查询保留 `search_vector @@ plainto_tsquery` 与 trigram similarity，同时增加扩展词逐项 `LIKE` 兜底，提升中文短语、品牌中英文和配件词的候选召回稳定性。
- SearchService 对明确关键词增加运行时强意图过滤，例如“智能手机 + 苹果”临时收敛为 `手机 + Apple`；含配件词的查询不强制主品/品牌过滤，以保留兼容配件召回。
- 建议卡中涉及当前结果统计的卡片由规则引擎优先生成，LLM 只能补充不同类型建议，不能覆盖官方/旗舰店数量这类可计算事实。

**影响**：
- `DATA_SOURCE=mock` 与 `DATA_SOURCE=postgres` 在“智能手机 + 苹果”“笔记本电脑”等演示检索意图上更一致。
- 强意图过滤只影响查询过程，不写回商品数据，不模拟原始数据中不存在的标签或属性。
- “只看官方/旗舰店”等筛选卡片点击后应作用于当前结果集，卡片文案数量与点击后的列表数量保持一致。
- 这仍是轻量检索增强，不替代后续独立搜索服务、向量召回或商品知识库；但已经足够支撑当前本地生产级演示的全文检索与模糊搜索能力。

## 2026-06-06：落地类目词表护栏与 PostgreSQL 全文/模糊检索

**状态**：Accepted

**背景**：当前规则层已经明确只作为演示护栏，不承担生产级优秀召回目标。但为了让 PostgreSQL 数据源更接近真实数据管理能力，需要把候选召回从单一 trigram 条件升级为数据库可索引的全文检索 + 模糊搜索组合，同时保持默认 Mock 模式不增加评委试用成本。

**决策**：
- 新增 `categoryLexicon.service.ts`，集中维护主品类、配件类目、主品词和配件词。
- SearchService 在评分前应用类目词表护栏：主商品意图默认排除明显配件，明确配件意图则允许配件进入结果。
- Mock `ProductCatalog` 和 SearchService 复用类目词表扩展关键词，避免本地 Mock 与 PostgreSQL 模式语义不一致。
- PostgreSQL schema 新增 `search_vector TSVECTOR` 和 GIN 全文索引，继续保留 `pg_trgm` 的 `searchable_text` 模糊索引。
- `PostgresDataSource` 关键词查询改为 `search_vector @@ plainto_tsquery` 优先，`pg_trgm similarity` 和 `LIKE` 兜底，并按全文/模糊相关度、评分、销量、价格排序。
- Mock 导入 PostgreSQL 时同步写入 `searchable_text` 与 `search_vector`；`tags` 不再参与可搜索文本。

**影响**：
- 评委无 PostgreSQL 时仍可用默认 Mock 路径快速演示。
- 配置 PostgreSQL 后，可展示组合索引、全文检索、trigram 模糊搜索和服务层护栏的生产演进能力。
- 该实现仍是轻量搜索能力，不替代独立搜索服务、向量召回、商品知识库和用户行为反馈。

## 2026-06-06：全品类主商品与配件边界只作为演示护栏

**状态**：Accepted

**背景**：外部商品数据只稳定提供标题、图片、价格、评分等原始字段，不能为了演示效果伪造不存在的标签。此前发现手机贴膜、手机壳等配件会被识别和检索结果误展示为手机整机；同类问题也可能出现在电脑、数码、鞋服等品类，例如电脑包、鼠标、表带、充电器、帽子、腰带等。当前项目没有真实搜索引擎、向量索引、点击行为或完整商品知识图谱，因此不应把简单规则匹配包装成优秀召回能力。

**决策**：
- 将导入分类规则扩展为全品类主商品/配件边界，但定位为演示防误导护栏，而不是生产级召回方案。
- 当前优先覆盖 `手机/手机配件`、`电脑/电脑配件`、`数码/数码配件`、`鞋服/服饰配件`。
- `tags` 不再承载模拟标签，继续作为兼容字段保留为空数组；检索只使用真实导入字段和规则推断出的基础字段。
- SearchService 增加通用 `CategoryIntentRule`：当用户表达主商品意图时默认压低明显配件，当用户明确表达配件词时允许配件进入结果。
- 业务排序信号（评分、销量、官方店）只能在语义字段已经命中的商品中加权，不能让无关商品仅凭业务分进入结果。
- 收紧反向同义词扩展：型号词不再被扩展成同品牌所有型号，避免 `MacBook` 召回 `iPhone` 这类跨商品污染。

**影响**：
- 当前优化的目标是排除明显不合理的演示结果和功能链路，例如“25 元手机”这类由配件误归类导致的误解。
- 评委快速试用时仍可使用 Mock 数据源；配置 PostgreSQL 后同一套数据和检索规则可切换到生产级数据源演示。
- 真正优秀的召回应在后续接入全文检索、向量召回、类目词表、商品知识库和用户行为反馈后实现；当前规则不承担该目标。

## 2026-06-06：PostgreSQL DataSource 作为可选生产数据源接入

**状态**：Accepted

**背景**：Redis 分布式请求保护和 PostgreSQL schema 已经完成，但商品查询仍默认走索引化 Mock 数据源。用户已完成 Redis/PostgreSQL 本地环境配置，并要求继续下一步开发，因此需要让后端真正具备 PostgreSQL 商品查询能力，同时不影响评委快速本地试用。

**决策**：
- 引入 `pg` 作为 PostgreSQL 驱动，并新增 `PostgresDataSource` 实现既有 `DataSource` 接口。
- 新增 `DATA_SOURCE=mock|postgres` 环境变量；默认仍为 `mock`。
- 请求体 `runtime.dataSource` 扩展为 `mock|postgres`，允许单次请求切换数据源。
- 新增 `backend/scripts/import_mock_products_to_postgres.mjs` 和 `npm run db:import:mock`，将 `data/mock_products.json` upsert 到 PostgreSQL `products` 表，并生成 `searchable_text`。
- `GET /api/v1/config/options` 和 `/health` 会在配置 `DATABASE_URL` 时暴露 PostgreSQL 可用性。

**影响**：
- 评委设备无需 Redis/PostgreSQL，默认 Mock 路径仍完整可用。
- 开发/答辩机器可切换到 PostgreSQL 展示生产级数据管理能力。
- 当前 PostgreSQL DataSource 已支持结构化筛选、价格/评分/销量过滤和 trigram 关键词召回；后续可继续把更多 SearchService 召回策略下推到 SQL 层。

## 2026-06-05：生产级能力先落地 Redis 分布式保护与索引化数据目录

**状态**：Accepted

**背景**：用户明确要求生产级数据管理和分布式高并发能力，并希望在专门分支中开发。上一轮只完成了单进程本地保护和生产路线说明，还不足以支撑多实例共享限流，也没有把本地数据查询从全量线性过滤推进到更高效的数据结构。

**决策**：
- 新建 `codex/prod-data-concurrency` 分支承载生产级专项开发。
- 请求保护中间件拆分为 `RateLimitStore` 与 `ConcurrencyStore`，默认使用内存实现；配置 `REQUEST_GUARD_STORE=redis` 后使用 Redis 共享速率限制和并发计数。
- 为避免新增网络依赖，Redis 访问先使用 Node.js 内置 TCP 实现最小 RESP 客户端；当前支持 `redis://`、AUTH、SELECT、INCR、PEXPIRE、PTTL、DECR 和 DEL。
- `MockDataSource` 改为启动时构建 `ProductCatalog`，对 id、类目、品牌、颜色和店铺类型建立索引，再进行价格、评分、销量、型号和关键词过滤。
- 新增 `backend/sql/001_product_schema.sql`，提供 PostgreSQL 商品表、识别会话表、组合索引、JSONB 索引和 `pg_trgm` 模糊搜索索引。

**影响**：
- 多个 Node.js 后端实例可以通过同一个 Redis 共享限流和并发闸门，避免单实例计数失真。
- 当前 Mock 数据查询更接近生产数据访问模式，结构化条件先索引收窄候选集合。
- PostgreSQL 实际查询 DataSource 尚未接入，因为当前仓库未安装 `pg` 或 Prisma Client 运行时依赖；下一步需要引入数据库驱动后将 `DataSource` 适配到 SQL 查询。

## 2026-06-05：为本地 Demo 补齐数据管理和并发保护边界

**状态**：Accepted

**背景**：当前商品数据量和请求量都不高，但真实业务链路包含图片识别、商品检索、LLM 调用、比价统计和建议生成。即使数据量较小，也需要体现后端对高成本请求、热点访问和突发并发的处理能力，避免架构只适合单人演示。

**决策**：
- 在 Express 层新增进程内请求保护中间件，默认对 `/product/recognize` 使用 10 次/分钟/IP 的更严格限流，对其他业务 API 使用 30 次/分钟/IP/路径限流。
- 新增进程内最大并发请求闸门，默认 `MAX_CONCURRENT_REQUESTS=64`，超限返回 `SERVICE_BUSY`。
- `/health` 与 `/config/options` 不参与限流，保证本地健康检查和配置发现稳定。
- 所有限流和并发阈值通过环境变量配置，并在 `.env.example` 与 API 文档中记录。
- 明确当前方案适用于单进程本地 Demo；生产多实例时应迁移到 Redis/API Gateway 共享限流，并将商品数据迁移到 PostgreSQL、全文检索或搜索服务。

**影响**：
- 后端新增 `backend/src/middleware/requestGuards.ts` 与对应测试，API 超限返回统一错误格式。
- 数据管理文档补充本地内存数据源、SearchService 统一检索、请求 `limit` 限制、数据库索引、缓存和搜索服务演进方案。
- 评审答辩可说明：当前项目在小数据量下仍保留了流量治理入口和生产化扩展路线。

## 2026-05-30：PDF 示例建议卡片补齐与历史价格走势暂不实现

**状态**：Accepted

**背景**：PDF 示例提到“查看同款低价”“只看官方旗舰店”“相似风格推荐”“查看历史价格走势”“筛选：颜色/品牌/尺码”。项目已实现低价建议，但官方/旗舰店、相似风格和属性筛选还需要成为可执行卡片；历史价格走势缺少时间序列数据支撑。

**决策**：
- `official_store` 升级为“只看官方/旗舰店”，过滤 `official` 与 `flagship` 两类店铺。
- 新增 `similar_style` 策略，基于当前结果的主类目和颜色触发 `search` 动作，召回相似商品。
- 新增 `attribute_filter` 策略，基于当前结果的颜色、品牌或尺码生成可点击筛选建议。
- LLM 建议结果与后端策略结果去重合并，保证真实 LLM 模式下仍保留可执行兜底卡片。
- “查看历史价格走势”暂不实现，避免在没有历史价格序列的情况下伪造图表或趋势。

**影响**：
- Flutter 建议卡片执行器新增 `search` 动作，并支持多店铺类型和属性筛选。
- 后端建议卡片测试覆盖新增策略。
- 演示时可说明历史价功能属于后续需要新增数据模型和数据源的扩展项。

## 2026-05-30：最终交付从线上 Demo 调整为本地 Demo

**状态**：Accepted

**背景**：用户确认不再考虑线上部署。PDF 课题材料允许提交线上演示环境，或提供清晰的本地环境搭建与启动指南。因此最终交付可以改为本地 Demo、演示视频、源码和文档材料。

**决策**：
- 最终交付目标调整为本地 Demo，不再准备线上部署地址。
- 移除线上部署专项文件 `.dockerignore`、`backend/Dockerfile`、`render.yaml`。
- `docs/deployment.md` 改写为本地交付方案，重点说明后端启动、Flutter Web 本地演示、Web/APK 构建产物和交付检查清单。
- `docs/user_action_checklist.md` 改为用户本机验证、端到端演示、可选真实 LLM 验证和演示视频录制清单。
- Flutter Web 的 `API_BASE_URL` 编译参数保留为可选能力；本地演示默认继续使用 `http://localhost:3000/api/v1`。

**影响**：
- 后续无需部署 Render、Railway、Vercel 或 Cloudflare Pages。
- 评审重点转为本地启动的可复现性、演示视频完整度、最小功能验证用例和答辩材料。
- 用户仍需在本机执行 Flutter 工具链命令并回传结果，Codex 继续避免运行 Flutter/Dart/Gradle/Chrome 命令。

## 2026-05-29：已废弃 - 最终交付采用线上 Demo，并补齐评审收口材料

**状态**：Superseded by 2026-05-30

**背景**：PDF 课题材料要求最终提交可运行 Demo、源码、README、分工说明、架构设计文档、API 说明和 3-5 分钟演示视频；答辩包含 5 分钟实机演示、10 分钟设计讲解和 15 分钟问答。当时用户确认最终提供线上 Demo，项目按个人项目说明。该方向已在 2026-05-30 改为本地 Demo。

**决策**：
- 最终演示目标调整为线上 Demo：Flutter Web 静态站点 + Node.js 后端 API。
- Flutter Web 后端地址通过 `--dart-define=API_BASE_URL=...` 注入，本地默认仍使用 `http://localhost:3000/api/v1`。
- 后端修正 `npm start` 到实际构建入口 `dist/src/index.js`，并新增 `backend/Dockerfile` 和 `.dockerignore` 支持线上部署。
- 新增根目录 `README.md`、`docs/demo_cases.md`、`docs/project_roles.md`、`docs/ai_coding_summary.md`，补齐评审交付材料。
- 个人项目分工说明按“本人负责全部核心模块”准备；若后续提交身份变化再调整。

**影响**：
- 该线上部署路线不再执行，相关文件已移除。
- 后端仍可通过本地 Node.js 运行，默认使用 Mock 数据源，不依赖数据库和 Redis。
- 评审材料现在能直接对应功能完整性、工程架构、AI 编排、Prompt 鲁棒性、AI Coding 总结和合规边界。

## 2026-05-28：以 Amazon Electronics 扩充本地电子商品演示库

**状态**：Accepted

**背景**：本地演示需要更多手机、电脑等电子商品，以便真实视觉 LLM 识别出常见电子产品后，SearchService 能在 mock 商品库中召回相近结果。用户新增了 `data/external/amazon_electronics/archive.zip`，其中包含商品标题、图片、链接、评分、评论数和价格，但没有可直接用于业务检索的中文类目或关键词。

**决策**：
- 新增 `scripts/import_amazon_electronics.mjs`，将解压后的 `electronics_product.csv` 转换为当前 `Product` Schema。
- 价格按 INR 解析并用 `INR_TO_CNY`（默认 0.087）换算为本地演示人民币价格。
- 标题、图片 URL、评分、评论数直接来自数据集；Amazon 链接、原始价格、来源 key 等保存在 `attributes` 中。
- 因数据集类目只有粗粒度 electronics，脚本基于标题规则推断 `手机`、`电脑`、`数码`、`家电`，并补齐可检索 tags。
- 平台、店铺类型和销量继续使用稳定哈希生成，保证重复导入结果可复现。
- 原始数据与中间文件继续通过 `.gitignore` 排除，只提交转换脚本和演示用 `data/mock_products.json`。

**影响**：
- `data/mock_products.json` 从 1120 条扩充到 3620 条，其中 Amazon Electronics 新增 2500 条。
- 手机和电脑品类明显增强：新增手机 508 条、电脑 365 条，适合后续真实视觉 LLM 本地验收。
- 该数据仍属于本地 mock 演示数据，不代表真实跨平台库存；后续若恢复真实平台接入，需要替换为合法数据源适配器或获得数据授权。

## 2026-05-28：SearchService 落地为商品检索统一入口

**状态**：Accepted

**背景**：商品库扩充后，直接依赖 `MockDataSource.search()` 做字段过滤会让视觉识别属性过于刚性。例如 LLM 识别到的品牌、颜色或型号稍有偏差时，商品检索可能为空；而真实数据源也不一定提供可直接匹配的关键词标签。

**决策**：
- 新增 `backend/src/services/search.service.ts`，在服务层统一执行候选召回、字段权重评分、业务信号排序和逐级放宽。
- `MockDataSource` 保持为数据读取与基础筛选适配器，控制器不再直接把它作为主要检索策略入口。
- `product/search`、`product/recognize`、`product/correct`、`filter/parse` 和 `suggestion/generate` 均接入 `SearchService`。
- 视觉识别与属性修正链路使用 `softAttributes`，将类目、品牌、型号、颜色作为评分信号；自然语言筛选中的价格、评分、店铺类型等用户明确条件仍作为硬过滤。
- API 响应新增 `search.strategy`、`search.relaxed`、`search.relaxedFields`，用于解释是否放宽了检索条件。

**影响**：
- 本地演示对 LLM 视觉结果更鲁棒，识别属性略有偏差时仍能返回相似商品。
- 后续可把 `matches[].score` 和 `matches[].reasons` 暴露给前端，用于展示“为什么推荐这些商品”。
- 真实数据源接入时，只需提供商品候选集合，检索策略仍可复用。

## 2026-05-26：商品检索规划为召回、评分与硬过滤架构

**状态**：Accepted

**背景**：扩充外部商品数据后发现，真实数据集通常不提供可直接匹配的 `keywords` 标签。视觉 LLM 返回的 `keywords` 更像自然语言线索，可能与商品标题、类目、描述或规格近似相关，但不会稳定等于数据源字段。如果继续依赖关键词字段或精确包含匹配，识别结果正确时也可能检索为空。

**决策**：
- 将 LLM/VLM 输出的 `keywords` 定义为召回线索，而不是必须存在于商品数据中的标签。
- 后续新增或重构 `SearchService`，内部执行 `buildQueryTerms -> recallCandidates -> scoreProduct -> applyHardFilters -> sortByScoreThenBusinessSignals`。
- 可搜索文本从 `title`、`category`、`brand`、`model`、`description`、`specifications`、`tags` 等商品字段构建。
- 标题、类目、品牌、型号作为高权重信号；颜色和标签作为中等权重信号；描述和规格作为弱权重信号。
- 用户明确表达的价格、评分、平台、店铺类型等条件作为硬过滤；视觉识别属性默认作为软评分信号，只有高置信度或用户确认后才升级为硬过滤。
- 当结果过少时，按品牌型号类目颜色、品牌类目、类目关键词、关键词、类目的顺序逐级放宽，并在响应中保留匹配原因与放宽信息。

**影响**：
- 本地 Mock 数据和后续真实数据源可以共用同一套检索语义，不再要求数据源必须有 `keywords`。
- 商品结果更容易解释，可向前端暴露 `reasons`、`score` 和放宽提示。
- 下一步实现重点从继续堆叠同义词表转为建设可测试的召回评分引擎。

## 2026-05-26：运行时配置拆分视觉与文本 LLM，并保留 Mock 回退

**状态**：Accepted

**背景**：当前商品数据仍以 Mock 为主，但比价和智能建议需要严格基于数据集合生成；同时本地演示需要允许配置 LLM 服务地址、模型和 API key，并区分视觉处理与文本推荐/筛选能力。

**决策**：
- 前后端统一使用 `runtime` 请求协议，包含 `dataSource`、`vision`、`text`。
- `dataSource` 当前仅开放 `mock`，后续真实合法 API 作为新数据源适配器接入。
- `vision` 和 `text` 分别支持 `mock` 与 OpenAI-compatible `llm` 模式，互不绑定。
- LLM 配置新增 `apiFormat`，先支持 `openai-compatible`、`volcengine-ark` 和 `ollama` 三种请求格式。
- Flutter 客户端使用 `shared_preferences` 在本地持久化上述设置，主界面只展示模式摘要；Base URL、模型名和 API key 仅在配置弹窗中填写，Apply 后关闭。
- LLM 输出必须经过 Zod Schema 校验；失败时视觉回退 Mock 识别，筛选回退规则解析，建议回退数据驱动策略。
- `/suggestion/generate` 支持直接接收当前商品列表，确保建议卡片中的价格、数量、平台等来自当前数据。

**影响**：
- 本地可以在无密钥环境继续演示 Mock 闭环，也可以接入本地或私有 LLM 做真实推理。
- API key 由前端本地设置传给后端请求，不写入代码或仓库文件。
- 本地持久化依赖客户端存储，清理站点数据或卸载 App 后配置会被清除。
- 后续若接入 Gemini、Anthropic 或其他真实平台，只需扩展 LLM adapter/DataSource，不改变前端主流程。

## 2026-05-26：Mock 检索增加关键词模糊召回

**状态**：Accepted

**背景**：视觉 LLM 返回的 `keywords` 通常是自然语言描述，不一定与 Mock 商品数据中的类目、标签、品牌完全一致。纯字面包含匹配会导致识别正确但检索为空。

**决策**：
- MockDataSource 在关键词检索前做归一化和同义词扩展。
- 字面包含失败时，用字符 bigram 相似度做轻量模糊召回。
- 结构化字段过滤仍保持精确匹配，作为结果收敛约束。

**影响**：
- 本地演示对 LLM 输出更鲁棒，如 `智能手机` 可召回 `手机`，`笔记本电脑` 可召回 `电脑`。
- 该方案不替代未来真实搜索能力；后续可扩展为全文检索、向量召回或类目词表聚类。

## 2026-05-26：用外部 Kaggle 电商数据扩充 Mock 商品库

**状态**：Accepted

**背景**：本地演示验收前，原有 120 条手工生成 Mock 商品覆盖面偏窄，不利于验证真实视觉 LLM 返回的多样商品关键词、图片、价格和类目。

**决策**：
- 原始数据集放入 `data/external/kaggle_ecommerce/`，并通过 `.gitignore` 排除。
- 新增 `scripts/import_kaggle_ecommerce.mjs` 将 `Combined_dataset.csv` 转换为当前 `Product` Schema。
- 转换结果写入 `data/processed/imported_products.json`，并合并到应用实际读取的 `data/mock_products.json`。
- 外部数据价格从 INR 以固定汇率折算为本地演示价格，平台、店铺类型、销量等字段按稳定规则补齐。

**影响**：
- 当前 `data/mock_products.json` 从 120 条扩展到 1120 条。
- 新增鞋服、箱包、家居、美妆、饰品等类目和真实图片 URL。
- 后续可复用导入脚本调整导入数量或映射策略。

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
## 2026-06-09：建议卡片 action-param 协议升级
**状态**：Accepted

**背景**：建议卡片的 LLM 提示词此前只要求 `params must match the action`，但 `SuggestionCard` Schema 对 `params` 使用宽松 `record`，无法阻止模型生成 `sort + store_types`、`filter + sortBy` 等不可执行或语义错配的卡片。

**决策**：
- 将 `SuggestionCard` Schema 升级为按 `action` 区分的校验结构：`sort` 只允许 `sortBy/order/groupBy`，`filter` 只允许店铺类型、评分和属性过滤，`search` 只允许相似/放宽搜索所需字段。
- LLM/Provider 返回的建议卡片在合并前再次执行 `suggestionCardSchema.safeParse`，无效卡片直接丢弃，规则策略卡片继续作为兜底。
- 优化 `suggestionPrompt`，为每种 action 明确列出唯一合法 params 字段、合法示例和禁止混用的字段。
- 补充测试覆盖 LLM 返回 action/params 错配时不会进入最终建议列表。

**影响**：
- 建议卡片从“提示词约束 + 前端容错”升级为“提示词引导 + 后端协议强校验 + 规则回退”。
- 后续新增卡片参数必须先扩展后端 Schema，再扩展前端执行器；不再允许把不同 action 的参数混在同一张卡片中。
