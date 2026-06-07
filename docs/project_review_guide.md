# 项目快速上手与评审技术指南

> 本文是理解 Snap2Price 当前实现的主入口。适合在答辩准备、代码走查和后续迭代前快速阅读。  
> 当前阶段：Phase 8，核心链路已实现，正在进行本地 Demo 回归与评审材料收口。

---

## 一、5 分钟快速掌握

### 1. 项目解决什么问题

用户看到一个商品，但不知道准确名称、难以直接检索，也不方便比较多个平台的价格。Snap2Price 将购物链路拆成：

```text
图片输入
-> 视觉识别商品属性
-> 召回相似商品
-> 展示跨平台比价
-> 生成可执行导购建议
-> 用自然语言继续筛选
-> 必要时修正识别属性
```

客户端使用 Flutter，后端使用 Node.js + TypeScript + Express。AI 推理只通过后端编排，不在端侧运行模型。

### 2. 当前可以演示什么

| 能力 | 当前状态 | 说明 |
|------|----------|------|
| 上传图片或拍照 | 已实现 | Flutter Web 支持选图，Android 支持拍照或选图 |
| 商品属性识别 | 已实现 | 支持 Mock 和可配置 LLM 两种模式 |
| 商品召回 | 已实现 | 用于支撑演示闭环和排除明显不合理结果；默认 Mock，本机可切 PostgreSQL 全文/模糊搜索。当前不是生产级优秀召回 |
| 智能建议 | 已实现 | 建议卡片可以真实触发排序、筛选或重新检索 |
| 自然语言筛选 | 已实现 | 支持价格、品牌、颜色、评分、销量、店铺类型 |
| 跨平台比价 | 已实现 | 按模拟淘宝、京东、拼多多统计最低价、均价和商品数 |
| 属性修正 | 已实现 | 修正类目、品牌、型号、颜色或尺码后重新检索 |
| Redis 分布式保护 | 已实现 | `REQUEST_GUARD_STORE=redis` 时共享限流和并发计数 |
| PostgreSQL 数据源 | 已实现 | `DATA_SOURCE=postgres` 或 `runtime.dataSource=postgres` 切换 |
| 历史价格走势 | 不实现 | 当前无历史价格时间序列，不展示虚构趋势 |
| 真实电商平台 API | 未接入 | 已预留数据源接口，当前只开放本地 Mock 数据源 |

### 3. 当前数据边界

- 默认应用读取 `data/mock_products.json`，当前约 3620 条商品，并在启动时建立 `ProductCatalog` 内存索引。
- 可选生产级数据源为 PostgreSQL，使用 `npm run db:import:mock` 将同一批演示商品导入 `products` 表。
- PostgreSQL schema 位于 `backend/sql/001_product_schema.sql`，包含组合索引、JSONB 索引、`tsvector` 全文检索索引和 `pg_trgm` 模糊搜索索引。
- 商品库由手工 Mock 数据和公开样例数据集转换结果组成。
- `platform` 会按规则或稳定哈希模拟分配为 `taobao`、`jd`、`pdd`。
- Amazon Electronics 导入商品的标题、图片、评分、评论数和原始价格来自公开样例数据；人民币价格为 INR 换算后的演示价。
- 模拟平台、销量和店铺类型用于本地演示，不代表真实库存或实时电商价格。
- 贴膜、手机壳、支架、镜头膜、电脑包、鼠标、键盘、表带、充电器等配件归入对应配件类目，避免被当作主品参与识别结果展示。
- 原始数据集与中间结果位于 `data/external/`、`data/processed/`，被 `.gitignore` 排除，不提交仓库。

---

## 二、核心要求与真正的拓展

答辩时应先区分课题要求和项目额外优化，避免将基础功能包装为拓展。

### 1. 课题核心要求

以下属于基础功能或明确要求：

- 拍照或上传图片识别商品。
- 展示导购建议卡片。
- 使用自然语言筛选商品。
- 展示商品列表和跨平台比价。
- 允许用户修正识别属性。
- 建议卡片示例：查看同款低价、官方/旗舰店、相似风格、颜色/品牌/尺码筛选。

### 2. 在核心要求之上的体验延伸

#### 2.1 面向不稳定 AI 输出的演示护栏与解释

视觉模型返回的关键词不一定与商品数据完全一致。例如模型可能返回“笔记本电脑”，而数据中只有“电脑”、具体型号或英文标题。

项目额外实现的目标不是做优秀召回，而是让本地演示不被明显不合理结果打断：

- 关键词归一化。
- 中英文同义词扩展。
- 字符 bigram 模糊相似度。
- 标题、类目、品牌、型号、颜色、描述、属性多字段评分。
- 结果不足时逐级放宽品牌、型号、颜色等条件。
- 主商品和配件类目词表护栏，避免贴膜、电脑包、表带等明显配件被当成主商品展示。
- PostgreSQL 模式下用全文检索优先召回候选，trigram 模糊搜索和包含匹配兜底。
- 前端显示“已放宽部分检索条件”和具体字段。

业务价值：减少“视觉识别基本正确，但商品列表为空”或“配件被当成主商品”的演示问题，同时让用户知道系统何时放宽了条件。答辩时应明确说明：当前规则层只是本地 Demo 护栏，真实优秀召回需要搜索引擎、向量召回、类目词表、商品知识库和行为反馈。

核心实现：

- `backend/src/services/search.service.ts`
- `backend/src/data/sources/mock.source.ts`
- `flutter_app/lib/main.dart` 中 `_SearchMetaNotice`

#### 2.2 视觉模型与文本模型分开配置

项目将 AI 能力拆成两组运行时配置：

- `vision`：图片识别。
- `text`：自然语言筛选与建议个性化。

两组配置可以分别选择 `Mock` 或 `LLM`，并分别填写 API format、Base URL、API key 和模型名或 Ark EP。

业务价值：视觉识别和文本理解的成本、性能、准确率要求不同。用户可以只启用视觉 LLM，也可以分别接入不同模型。

核心实现：

- `flutter_app/lib/main.dart` 中运行时设置弹窗与 `_runtimeConfig()`
- `backend/src/schemas/request.ts` 中 `runtimeConfigSchema`
- `backend/src/ai/providers/runtime.ts`

#### 2.3 AI 异常自动回退

AI 服务可能因 URL 错误、EP 错误、网络异常、返回非 JSON 或 Schema 不匹配而失败。项目为三条 AI 链路分别提供回退：

| AI 任务 | 首选路径 | 回退路径 |
|---------|----------|----------|
| 图片识别 | 视觉 LLM | `MockAIProvider` |
| 自然语言筛选 | 文本 LLM | 本地规则解析器 |
| 智能建议 | 文本 LLM | 数据驱动策略引擎 |

业务价值：模型服务异常时，Demo 和基础购物流程仍然可用。

#### 2.4 本地配置持久化与隐私保护

LLM 配置由用户在 Flutter 弹窗中填写，点击 Apply 后保存在客户端本地：

- 主界面不明文显示 Base URL、模型名和 API key。
- API key 不写入代码、后端 `.env` 或仓库。
- 清理浏览器站点数据、卸载 App 或更换设备后需要重新填写。

业务价值：本地演示更顺畅，同时避免敏感配置进入版本控制。

当前边界：`shared_preferences` 解决的是本地持久化和避免进入仓库，不等同于加密安全存储。若进入生产环境，应改用平台安全存储、服务端密钥托管或受控代理，避免长期在普通客户端存储中保存 API key。

#### 2.5 可复现的数据导入流程

公开样例数据集通常缺少适合业务检索的中文类目、平台和店铺信息。项目新增转换脚本：

- `scripts/import_kaggle_ecommerce.mjs`
- `scripts/import_amazon_electronics.mjs`

转换脚本会：

- 解析 CSV。
- 推断中文类目、品牌、颜色和尺码。
- 将贴膜、手机壳、支架、镜头膜、电脑包、鼠标、键盘、表带、充电器等从对应主品类目拆分到配件类目。
- 换算演示价格。
- 使用稳定哈希补齐模拟平台、店铺类型和销量。
- 保留来源信息到 `attributes`。
- 生成可复现结果，避免每次导入产生完全不同的数据。

业务价值：新数据集不需要人工逐条清洗，也能较快进入本地检索链路；不存在的标签不会被伪造成真实商品字段。

---

## 三、系统整体模块划分

### 1. 总体架构

```mermaid
flowchart LR
  User["用户"] --> Flutter["Flutter Web / Android"]
  Flutter --> API["Express REST API"]
  API --> Runtime["Runtime Config<br/>Vision / Text 分离"]
  Runtime --> AI["AIProvider<br/>Mock / LLM"]
  API --> Search["SearchService<br/>召回 / 评分 / 放宽"]
  API --> Suggest["SuggestionService<br/>策略建议 + 可选 LLM"]
  Search --> Source["DataSource<br/>MockDataSource / PostgresDataSource"]
  Source --> JSON["data/mock_products.json"]
  Source --> PG["PostgreSQL products"]
  AI --> Validate["JSON 解析 / Normalize / Zod 校验"]
  Validate --> Search
  Search --> Stats["ProductStats<br/>平台最低价 / 均价 / 数量"]
  Stats --> Flutter
  Suggest --> Flutter
```

### 2. Flutter 客户端

当前主要实现集中在 `flutter_app/lib/main.dart`。

| 模块 | 责任 |
|------|------|
| 图片输入 | 选图、拍照、压缩、预览、base64 上传 |
| 运行时设置 | 配置数据源、视觉模型、文本模型；保存本地设置 |
| API Client | 调用识别、搜索、排序、修正、筛选、建议接口 |
| 识别属性区 | 展示类目、品牌、型号、颜色、置信度和 AI 回退信息 |
| 建议卡片区 | 展示建议并执行 `sort`、`filter`、`search` 动作 |
| 比价面板 | 展示全局和各平台最低价、均价、商品数 |
| 商品列表 | 展示标题、价格、平台、店铺类型、销量、评分 |
| 检索提示 | 展示完整匹配或逐级放宽状态 |

### 3. Express API 层

主要路由：

| API | 作用 | 控制器 |
|-----|------|--------|
| `GET /api/v1/health` | 健康检查 | `routes/health.routes.ts` |
| `GET /api/v1/config/options` | 可选配置项 | `routes/config.routes.ts` |
| `POST /api/v1/product/recognize` | 识别图片并召回商品 | `controllers/product.controller.ts` |
| `POST /api/v1/product/search` | 直接检索商品 | `controllers/product.controller.ts` |
| `POST /api/v1/product/sort` | 对商品列表排序 | `controllers/product.controller.ts` |
| `POST /api/v1/product/correct` | 修正属性并重新检索 | `controllers/product.controller.ts` |
| `POST /api/v1/filter/parse` | 解析自然语言筛选并刷新商品 | `controllers/filter.controller.ts` |
| `POST /api/v1/suggestion/generate` | 生成建议卡片 | `controllers/suggestion.controller.ts` |

API 输入通过 Zod 校验，统一返回 `{ success: true, data }` 或稳定错误结构。

### 4. AI Provider 层

统一接口位于 `backend/src/ai/providers/types.ts`：

```typescript
interface AIProvider {
  readonly name: 'mock' | 'volcengine' | 'llm';
  recognizeProduct(image: string): Promise<ProductAttributes>;
  parseFilterQuery?(query: string): Promise<FilterConditions>;
  generateSuggestions?(products: Product[]): Promise<SuggestionCard[]>;
}
```

当前实现：

| Provider | 状态 | 用途 |
|----------|------|------|
| `MockAIProvider` | 已实现 | 无密钥演示和失败回退 |
| `LocalLLMProvider` | 已实现 | OpenAI-compatible、Volcengine Ark、Ollama native |
| `VolcengineAIProvider` | 占位 | 旧式独立签名客户端预留，不是当前 Ark EP 调用路径 |

### 5. 数据源层

统一接口位于 `backend/src/data/sources/interface.ts`：

```typescript
interface DataSource {
  readonly name: string;
  search(params: SearchParams): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
}
```

当前已注册并支持：

| 数据源 | 状态 | 说明 |
|--------|------|------|
| `MockDataSource` | 默认启用 | 从 `data/mock_products.json` 读取商品，并由 `ProductCatalog` 建立内存索引 |
| `PostgresDataSource` | 可选启用 | 配置 `DATABASE_URL` 并导入数据后，可通过环境变量或请求级 runtime 切换 |

运行档位：

```env
DATA_SOURCE=mock
REQUEST_GUARD_STORE=memory
```

用于评委快速试用，无需 Redis/PostgreSQL。

```env
DATA_SOURCE=postgres
REQUEST_GUARD_STORE=redis
```

用于生产级演示，展示 PostgreSQL 商品查询和 Redis 分布式请求保护。

### 6. 业务服务层

| 服务 | 责任 |
|------|------|
| `RecognitionService` | AI 识别、失败回退、商品检索、统计组装 |
| `SearchService` | 多字段召回、评分排序、硬过滤、逐级放宽 |
| `SuggestionService` | 规则策略建议、可选 LLM 建议、去重合并 |
| `FilterService` | 文本 LLM 筛选解析、规则回退、条件转换 |
| `ProductStatsService` | 总体与平台维度价格统计 |
| `CorrectionService` | 修正属性、重建关键词 |
| `SortService` | 综合、价格、销量、评分排序 |

---

## 四、工程架构设计与可扩展性

### 1. 为什么拆分 DataSource、SearchService 和 SuggestionService

三个模块解决不同问题：

| 模块 | 关注点 |
|------|--------|
| `DataSource` | 商品从哪里来，如何读取候选集合 |
| `SearchService` | 候选商品如何召回、过滤、评分和放宽 |
| `SuggestionService` | 基于当前商品集合给用户什么决策建议 |

这样接入新平台时，不需要重写 AI 识别、自然语言筛选和建议逻辑。

### 2. 新数据源如何接入

当前已完成扩展基础，但未接入真实平台。新增合法平台 API 时需要：

1. 实现新的 `DataSource`，例如 `JdDataSource`。
2. 将平台 API 响应映射为统一 `Product` Schema。
3. 在 `DataSourceFactory` 中注册。
4. 扩展 `runtimeConfigSchema.dataSource` 可选值。
5. 将控制器当前默认的 `get('mock')` 改为按运行时配置选择数据源。
6. 增加鉴权、限流、超时、缓存和错误处理。

重要说明：接口和 Factory 已存在，因此架构容易扩展；但当前 UI 中只有 `Mock` 可选，真实平台并未完成接入。

### 3. 新模型如何接入

常见情况不需要新增 Provider：

- OpenAI-compatible 服务：填写 Base URL、API key、模型名。
- Volcengine Ark：填写 `https://ark.cn-beijing.volces.com/api/v3`、API key、Ark EP。
- Ollama：填写本地地址与模型名。

需要支持新的非兼容协议时：

1. 新增 Provider 或扩展 `LocalLLMProvider` 的 payload 适配。
2. 扩展 `apiFormatSchema`。
3. 在 Flutter 下拉框新增格式选项。
4. 复用现有 Prompt、Zod Schema 和回退逻辑。

### 4. SearchService 如何升级

当前检索已支持 Mock 索引化数据源和 PostgreSQL 数据源，足够支撑本地演示闭环和明显异常结果过滤。后续如果追求真实召回质量，应将候选召回升级为：

- Elasticsearch。
- 向量检索。
- 关键词 + 向量的混合召回。

业务层仍可保留当前硬过滤、放宽策略和解释元信息，但当前规则召回不应被描述为生产级优秀召回。

---

## 五、AI 任务调度与编排机制

### 1. 为什么不让 LLM 直接完成所有业务

LLM 擅长理解图片和自然语言，但不适合作为价格统计、业务过滤和排序的唯一来源。项目采用：

```text
AI 提取结构化意图
-> Schema 校验
-> 确定性业务服务执行
-> 必要时回退
```

这样可以减少模型幻觉，并保证价格、数量和平台统计来自商品数据。

### 2. 图片识别链路

```mermaid
sequenceDiagram
  participant F as Flutter
  participant C as ProductController
  participant R as RecognitionService
  participant A as Vision AIProvider
  participant S as SearchService
  participant D as DataSource

  F->>C: POST /product/recognize<br/>image + runtime.vision
  C->>R: recognize(...)
  R->>A: recognizeProduct(image)
  A-->>R: ProductAttributes JSON
  R->>R: JSON parse / normalize / Zod 校验
  R->>S: keywords + category + brand + color
  S->>D: 读取候选商品
  D-->>S: Product[]
  S-->>R: products + search meta
  R-->>F: attributes + products + stats + ai + search
```

关键点：

- 视觉模型只提取类目、品牌、型号、颜色、尺寸和关键词等可见属性。
- 视觉模型不得估价。
- 图片识别失败时使用 `MockAIProvider` 回退。
- 视觉属性默认作为软信号，降低模型轻微误差导致空结果的概率。

### 3. 自然语言筛选链路

```mermaid
flowchart TD
  Input["用户输入<br/>3000 元以内，评分 4.5 以上，只看官方店"] --> API["POST /filter/parse"]
  API --> Text["Text AIProvider"]
  Text --> JSON["FilterConditions JSON"]
  JSON --> Validate["Zod 校验"]
  Validate -->|成功| Convert["转换为 SearchParams"]
  Validate -->|失败| Rule["本地规则解析器"]
  Rule --> Convert
  Convert --> Search["SearchService 硬过滤 + 排序"]
  Search --> Result["商品列表 + 比价统计 + 检索说明"]
```

关键点：

- LLM 只负责将自然语言转换为结构化筛选条件。
- 用户明确提出的价格、评分、销量和店铺类型属于硬过滤。
- 筛选执行仍由 SearchService 完成。

### 4. 智能建议链路

```mermaid
flowchart TD
  Products["当前商品集合"] --> Stats["计算最低价、平台数、店铺数、评分、销量"]
  Stats --> Rule["SuggestionStrategy[] 数据策略"]
  Products --> LLM["可选 Text LLM"]
  Stats --> LLM
  LLM --> Validate["SuggestionCard[] Zod 校验"]
  Rule --> Merge["按 type 去重合并"]
  Validate --> Merge
  Merge --> Cards["最多 5 张可执行卡片"]
  Cards --> Flutter["Flutter 执行 sort / filter / search"]
```

当前策略：

| 类型 | 触发条件 | 动作 |
|------|----------|------|
| `broaden_search` | 无商品 | 放宽筛选 |
| `price_compare` | 至少两个商品 | 价格升序 |
| `official_store` | 有官方或旗舰店 | 筛选官方与旗舰店 |
| `attribute_filter` | 有颜色、品牌或尺码 | 按属性收窄结果 |
| `similar_style` | 有稳定类目 | 重新召回相似商品 |
| `hot_pick` | 有销量 | 按销量排序 |
| `high_rating` | 有高评分商品 | 按评分过滤 |
| `platform_compare` | 覆盖至少两个平台 | 按低价比较平台差异 |

关键点：

- 价格、数量、平台、评分和销量来自当前商品集合。
- LLM 失败时，规则建议仍可用。
- LLM 有输出时，也会与规则结果去重合并，防止模型遗漏关键卡片。

### 5. 统一回退机制

识别接口额外返回：

```json
{
  "ai": {
    "requestedMode": "llm",
    "activeProvider": "mock",
    "usedFallback": true,
    "fallbackReason": "LLM request failed with 404: ..."
  }
}
```

这样前端和评委可以区分“用户请求真实 LLM”和“实际是否发生回退”。

---

## 六、Prompt 设计

### 1. Prompt 的总体原则

Prompt 位于 `backend/src/ai/prompts.ts`。三个任务使用独立 Prompt：

| Prompt | 任务 | 输出 |
|--------|------|------|
| `visionRecognitionPrompt` | 图片识别 | `ProductAttributes` |
| `filterParsingPrompt` | 自然语言筛选 | `FilterConditions` |
| `suggestionPrompt` | 智能建议 | `{ suggestions: SuggestionCard[] }` |

稳定结构化输出依赖多层机制：

1. 一个 Prompt 只承担一种任务。
2. System Prompt 明确要求只返回 JSON，不返回 Markdown 或解释。
3. Prompt 内提供完整 JSON 形状和示例。
4. 明确可选字段、枚举和禁止事项。
5. 输出先 JSON 解析，再做兼容归一化，再通过 Zod Schema 校验。
6. 失败时进入 Mock、规则或数据策略回退。

### 2. 视觉识别 Prompt

视觉 Prompt 只要求：

```json
{
  "category": "手机",
  "brand": "Apple",
  "model": "iPhone 15",
  "color": "黑色",
  "size": null,
  "keywords": ["手机", "Apple", "iPhone 15", "黑色"],
  "confidence": 0.86
}
```

特别约束：

- 不要求视觉模型返回价格。
- 不允许从图片估算价格。
- 不确定字段可以返回 `null`。
- `keywords` 必须是用于召回的字符串数组。

后端兼容层会：

- 将缺失的 `price_range` 补为 `null`。
- 将字符串形式的 `keywords` 拆分为数组。
- 将历史错误格式的价格字符串尽量转换为对象。

### 3. 筛选 Prompt

文本筛选 Prompt 的输出形状：

```json
{
  "price": { "max": 3000 },
  "rating": { "min": 4.5 },
  "store_type": "official"
}
```

特别约束：

- 未提到的字段省略，不猜测。
- `store_type` 只能是 `official`、`flagship`、`regular`。
- 颜色允许字符串或数组。

### 4. 建议 Prompt

建议 Prompt 会接收当前商品样例和统计数据，并明确：

- 只能使用传入数据。
- 不得编造价格、数量、平台、评分或销量。
- 只输出 3-5 张建议卡片。
- `action` 只能是 `sort`、`filter`、`search`。
- 不生成历史价格走势卡片，因为没有历史时间序列。

### 5. API 格式差异处理

| API format | 请求路径 | 结构化输出处理 |
|------------|----------|----------------|
| `openai-compatible` | `{baseUrl}/chat/completions` | 发送 `response_format: { type: "json_object" }` |
| `volcengine-ark` | `{baseUrl}/chat/completions` | 依赖 Prompt JSON 约束与 Zod 校验，不强制发送 `response_format` |
| `ollama` | `{baseUrl}/api/chat` | 发送 `format: "json"` |

Ark 不强制发送 `response_format`，是为了兼容部分模型或 EP 不支持 `json_object` 的情况。

---

## 七、核心业务实现逻辑

### 1. 商品检索

`SearchService` 的流程：

```text
读取候选商品
-> 应用价格、评分、销量、店铺类型等硬过滤
-> 构建类目、品牌、型号、颜色和关键词查询项
-> 对标题、类目、品牌、型号、颜色、描述、属性评分
-> 加入评分、销量、官方店等业务信号
-> 结果不足时逐级放宽
-> 返回商品与 search meta
```

不同字段权重不同：

| 字段 | 作用 |
|------|------|
| 标题 | 主要召回信号 |
| 类目 | 高权重，关键词命中时额外加权 |
| 品牌 | 高权重 |
| 型号 | 高权重 |
| 颜色 | 中等权重 |
| 描述、attributes | 弱信号补充 |

### 2. 跨平台比价

`ProductStatsService` 基于当前商品列表计算：

- 总商品数。
- 总最低价。
- 总均价。
- 每个平台商品数。
- 每个平台最低价。
- 每个平台均价。

平台字段为本地模拟数据，不代表实时电商报价。

### 3. 属性修正

属性修正流程：

```text
用户点击属性标签
-> Flutter 弹窗填写正确值
-> POST /product/correct
-> CorrectionService 更新属性并重建关键词
-> SearchService 重新检索
-> 返回新商品、统计和检索说明
```

### 4. 建议卡片执行

Flutter 根据卡片 `action` 执行：

| action | 前端行为 |
|--------|----------|
| `sort` | 调用 `/product/sort` |
| `filter` | 在当前商品集合应用店铺、评分或属性过滤，并重算统计 |
| `search` | 调用 `/product/search` 重新召回商品 |

### 5. 数据导入

Amazon Electronics 导入脚本会：

```text
CSV 行
-> 提取标题、图片、链接、价格、评分和评论数
-> 推断类目、品牌、颜色、型号和尺码
-> 换算人民币演示价格
-> 稳定哈希生成模拟平台、店铺和销量
-> 映射为统一 Product Schema
-> 合并到 data/mock_products.json
```

---

## 八、隐私、安全与合规

- 不使用端侧 AI SDK，所有 AI 任务由后端调用链执行。
- 不编写电商爬虫，不绕过平台规则抓取数据。
- API key 不写入代码、文档示例值、测试快照或 Git 仓库。
- Flutter 主界面不明文展示 API key。
- 当前客户端使用 `shared_preferences` 持久化配置，适合本地 Demo；生产环境应改为平台安全存储或服务端密钥托管。
- `.env`、原始数据集、中间转换结果、构建目录均被 `.gitignore` 排除。
- 用户图片通过后端发送到用户自己配置的模型服务。后续若进入生产环境，还需要补充图片生命周期、日志脱敏、访问控制和隐私协议。

---

## 九、当前限制与后续方向

| 项目 | 当前限制 | 后续方向 |
|------|----------|----------|
| 商品数据源 | 只有 Mock 数据源 | 接合法平台开放 API 或授权数据源 |
| 平台价格 | 模拟平台和演示价格 | 接入真实 API 后展示实时或准实时价格 |
| 历史价格走势 | 无时间序列，不实现 | 新增价格快照表、定时任务和走势图 |
| 商品存储 | 默认 JSON，已支持 PostgreSQL 可选数据源 | 接真实数据导入、价格快照和授权平台数据 |
| 检索 | Mock 索引 + PostgreSQL 全文/trigram 候选召回 + 服务层类目词表护栏 | 独立搜索服务、向量检索或混合召回 |
| 用户画像 | 尚未实现 | 增加用户偏好和交互行为存储 |
| 真实 LLM 效果 | 需本机配置 EP 验证 | 固定样例回归，记录模型效果 |

---

## 十、评审问题回答模板

### Q1：做了哪些功能拓展或体验延伸？

课题要求的拍照识别、建议卡片、自然语言筛选、比价和属性修正均已完成。在此基础上，项目额外补充了：

1. 面向真实 AI 不稳定输出的演示护栏：多字段匹配、有限同义词、逐级放宽和主品/配件类目词表控制。
2. 检索放宽可解释提示，让用户知道哪些条件被放宽。
3. 视觉模型与文本模型分开配置，可按成本和效果组合使用。
4. AI 失败自动回退，保证模型异常时主链路仍可演示。
5. LLM 配置客户端本地持久化和敏感信息隐藏。
6. 面向公开数据集的可复现转换脚本，降低新增演示数据成本。

### Q2：架构可扩展性体现在哪里？

项目将数据读取、检索策略、建议策略和 AI 调用分层：

- 新平台通过实现 `DataSource` 并注册 Factory 接入。
- 新模型通过配置 OpenAI-compatible、Ark、Ollama，或新增 Provider 适配。
- 更强搜索可以替换 SearchService 内部召回方式；当前规则层主要用于排除不合理演示结果。
- 新建议可以增加 `SuggestionStrategy`，前端继续使用统一 action 协议。

需要诚实说明：当前真实平台尚未接入，UI 只开放 Mock 数据源；扩展边界已准备好，但接入仍需要合法 API、字段映射和运行时选择。

### Q3：AI 做了哪些任务编排，Prompt 如何保证结构化输出？

项目将 AI 拆为视觉识别、自然语言筛选和智能建议三种任务。AI 只负责提取结构化属性或意图，检索、价格统计和业务过滤仍由确定性服务完成。

Prompt 使用单任务、严格 JSON、完整示例、枚举约束和禁止事项。输出还要经过 JSON 解析、兼容归一化和 Zod Schema 校验。失败时分别回退 Mock、规则解析器和数据策略引擎。

### Q4：工程落地细节有哪些？

重点包括：

- SearchService 多字段加权召回、模糊匹配和逐级放宽。
- ProductStatsService 按当前商品集合计算跨平台统计。
- SuggestionService 用策略引擎生成数据驱动卡片，并与 LLM 建议合并。
- Flutter 使用 `sort`、`filter`、`search` action 执行卡片。
- 属性修正后重建关键词并重新检索。
- Flutter 使用 `shared_preferences` 本地保存 LLM 配置。
- 导入脚本使用稳定哈希补齐模拟字段，保证数据可复现。

---

## 十一、推荐阅读顺序

首次接手项目建议按以下顺序阅读：

1. 本文：整体认识、答辩口径和真实边界。
2. `README.md`：本地启动方式。
3. `docs/demo_cases.md`：固定演示样例。
4. `docs/runtime_config.md`：Mock / LLM 配置和隐私边界。
5. `docs/review_architecture.md`：10 分钟架构讲解图。
6. `docs/api_examples.md` 与 `docs/openapi.yaml`：API 契约。
7. `backend/src/services/search.service.ts`：检索核心。
8. `backend/src/services/suggestion.service.ts`：建议核心。
9. `backend/src/ai/providers/llm.provider.ts`：真实 LLM 调用与兼容处理。
10. `flutter_app/lib/main.dart`：端到端交互实现。
