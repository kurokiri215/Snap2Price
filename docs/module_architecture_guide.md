# 系统模块划分与工程架构讲解

> 面向项目学习、答辩讲解和后续扩展。本文按“用户链路 -> 工程分层 -> 模块职责 -> 扩展点”的顺序解释当前系统。

---

## 一、系统解决的问题

本项目把“看到商品但不知道如何搜索、如何比较价格”的场景拆成一条可验证链路：

```text
图片输入
-> 后端 AI/Mock 识别商品属性
-> 商品数据源召回候选
-> SearchService 评分、硬过滤、逐级放宽
-> Flutter 展示商品、比价统计和智能建议
-> 用户通过建议卡片或自然语言继续筛选
-> 必要时修正识别属性并重新检索
```

核心原则是：AI 负责理解图片和自然语言，工程代码负责校验、检索、过滤、排序、统计和可解释展示。

---

## 二、整体模块图

```mermaid
flowchart LR
  User["用户 / 评委"] --> Flutter["Flutter Web / Android"]
  Flutter --> API["Express REST API"]
  API --> Guard["请求保护<br/>限流 / 并发闸门"]
  API --> Runtime["Runtime Config<br/>Mock / LLM<br/>Mock / PostgreSQL"]
  Runtime --> AI["AI Provider<br/>Mock / OpenAI-compatible / Ark / Ollama"]
  API --> Recognition["RecognitionService"]
  API --> Filter["FilterService"]
  API --> Suggestion["SuggestionService"]
  API --> Search["SearchService"]
  Search --> DataSource["DataSource Interface"]
  DataSource --> Mock["MockDataSource<br/>ProductCatalog 内存索引"]
  DataSource --> PG["PostgresDataSource<br/>全文 / 模糊 / 索引查询"]
  Recognition --> Search
  Filter --> Search
  Suggestion --> Stats["ProductStatsService"]
  Search --> Stats
  Stats --> Flutter
  Suggestion --> Flutter
```

---

## 三、工程分层

| 层级 | 主要文件 | 职责 |
|---|---|---|
| Flutter 客户端 | `flutter_app/lib/main.dart` | 图片选择/拍照、运行时配置、API 调用、状态管理、识别属性、商品列表、建议卡片、自然语言筛选 UI |
| API 路由层 | `backend/src/routes/*.ts` | 注册 REST 路由，统一挂载到 `/api/v1` |
| 控制器层 | `backend/src/controllers/*.ts` | 校验请求、读取 runtime、调用业务服务、返回统一响应 |
| 业务服务层 | `backend/src/services/*.ts` | 识别编排、检索、筛选、建议生成、排序、统计、属性修正 |
| AI Provider 层 | `backend/src/ai/providers/*.ts` | 抽象 Mock/LLM/Volcengine 等模型调用方式 |
| 数据源层 | `backend/src/data/sources/*.ts` | 抽象 Mock JSON 与 PostgreSQL 数据源 |
| 数据结构与校验 | `backend/src/schemas/*.ts` | Product、FilterConditions、SuggestionCard、Runtime 等 Zod Schema |
| 基础设施 | `backend/src/middleware/*.ts`, `backend/src/infrastructure/*.ts` | 错误处理、请求保护、Redis RESP 客户端 |
| 数据与脚本 | `data/`, `scripts/`, `backend/scripts/`, `backend/sql/` | Mock 数据生成、外部样例转换、PostgreSQL 建表与导入 |

---

## 四、核心模块职责

### 1. Flutter 客户端

当前 Flutter 代码集中在 `flutter_app/lib/main.dart`，优点是评审阶段便于快速定位完整链路。主要状态包括：

| 状态 | 含义 |
|---|---|
| `_selectedImageBase64` | 当前选择/拍摄图片的 base64 |
| `_recognition` | 后端识别出的商品属性 |
| `_products` | 当前 UI 正在展示的商品列表 |
| `_suggestionBaseProducts` | 最近一次识别或属性修正后的基准商品集 |
| `_naturalFilterProducts` | 自然语言筛选后的基准商品集 |
| `_suggestions` | 当前识别上下文生成的建议卡片 |
| `_activeSuggestionId` | 当前生效的建议卡片指纹 |
| `_conditions` | UI 展示的自然语言条件和卡片条件 |

Flutter 不做端侧 AI，只负责采集、展示和交互。

### 2. RecognitionService

入口是 `/product/recognize`。它负责：

1. 根据 runtime 选择 Mock 或 LLM provider。
2. 得到结构化商品属性。
3. 调用 SearchService 检索商品。
4. 计算 ProductStats。
5. 返回 attributes、products、stats、ai、search 元信息。

### 3. SearchService

SearchService 是商品检索的统一入口。识别、属性修正、自然语言筛选和直接搜索都应经过它，而不是在控制器里各自写过滤逻辑。

主要职责：

| 能力 | 当前实现 |
|---|---|
| 关键词扩展 | `searchKeyword.service.ts` 维护同义词、短语拆分和类目词表扩展 |
| 类目护栏 | `categoryLexicon.service.ts` 区分主品类与配件类目 |
| 候选召回 | Mock 走 ProductCatalog 内存索引；PostgreSQL 走全文检索、trigram 和 LIKE 兜底 |
| 评分排序 | 类目、品牌、型号、颜色、关键词、销量、评分等信号加权 |
| 硬过滤 | 用户明确条件，如价格、评分、店铺类型，必须严格执行 |
| 逐级放宽 | 结果不足时放宽型号、颜色、品牌等非绝对条件 |
| 解释信息 | 返回 `search.strategy`、`relaxed`、`relaxedFields`，商品内部可带 match reasons |

### 4. SuggestionService

SuggestionService 根据当前商品集合生成可执行卡片，不凭空编造价格结论。

数据来源优先级：

1. 前端传入当前 `products`，基于当前集合统计。
2. 规则策略生成低价、官方/旗舰店、高评分、热销、属性筛选等卡片。
3. LLM 模式下可生成补充建议，但会和规则建议去重合并。

### 5. FilterService

FilterService 把自然语言变成结构化条件：

```text
"3000 元以内，评分 4.5 以上，只看官方店"
-> { price: { max: 3000 }, rating: { min: 4.5 }, store_type: "official" }
```

LLM 失败时回退本地规则解析。真正的商品过滤仍由 SearchService 或前端当前结果集过滤逻辑执行。

### 6. DataSource

数据源通过接口隔离：

| 数据源 | 用途 |
|---|---|
| `MockDataSource` | 默认演示路径，读取 `data/mock_products.json`，启动时建立内存索引 |
| `PostgresDataSource` | 生产级本地演示路径，使用 PostgreSQL schema、索引、全文检索和模糊搜索 |

这样以后接入合法电商 API 或独立搜索服务时，控制器和 UI 不需要大改。

### 7. Request Guards

请求保护分两档：

| 模式 | 配置 | 用途 |
|---|---|---|
| 内存模式 | `REQUEST_GUARD_STORE=memory` | 快速 Demo，无需 Redis |
| Redis 模式 | `REQUEST_GUARD_STORE=redis` | 多实例共享限流和并发计数 |

`/product/recognize` 属于高成本请求，有更严格的并发和频率限制。

---

## 五、为什么这样设计

### 1. AI 与业务逻辑解耦

LLM/VLM 输出不稳定，所以后端必须做 Schema 校验、normalize、失败回退和检索兜底。这样模型可替换，业务逻辑仍稳定。

### 2. 检索与数据源解耦

SearchService 面向业务意图，DataSource 面向数据获取。Mock、PostgreSQL、未来搜索服务都可以作为候选来源接入。

### 3. 建议卡片基于当前结果集

建议卡片不是新的全库搜索入口，而是当前识别结果上的决策入口。这样卡片文案、数量和点击后的结果能保持一致。

### 4. 快速 Demo 与生产级演示并存

评委可用 Mock + memory 快速体验；需要展示工程能力时再启用 PostgreSQL + Redis。

---

## 六、扩展路径

| 扩展方向 | 当前基础 | 后续做法 |
|---|---|---|
| 新数据源 | `DataSource` interface | 新增合法 API adapter 或搜索服务 adapter |
| 更强召回 | `SearchService` | 接入向量召回、混合检索、商品知识库 |
| 新模型 | `AIProvider` + runtime config | 新增 provider 或扩展 OpenAI-compatible payload |
| 新建议卡 | `SuggestionCard.action + params` | 后端新增策略，前端按 action 执行 |
| 高并发 | request guards | Redis 计数、网关限流、队列、熔断和缓存 |
| 数据持久化 | PostgreSQL schema | 增加商品更新、会话记录、行为反馈 |

---

## 七、答辩讲解口径

可以这样概括：

> 系统不是简单调用一次视觉模型，而是把 AI 结果接入工程化链路：后端先用 Provider 抽象模型，再用 Schema 校验结构化输出，然后由 SearchService 将识别属性和自然语言条件转成可解释的召回、过滤和排序，最后基于当前结果集生成可执行建议卡片。Mock 数据和 Mock AI 保证评审快速体验，PostgreSQL 与 Redis 展示生产级数据管理和分布式请求保护的扩展能力。

---

## 八、结合代码理解架构

### 1. AI Provider 为什么可替换

对应文件：`backend/src/ai/providers/types.ts`

```typescript
export interface AIProvider {
  readonly name: 'mock' | 'volcengine' | 'llm';
  recognizeProduct(image: string): Promise<ProductAttributes>;
  parseFilterQuery?(query: string): Promise<FilterConditions>;
  generateSuggestions?(products: Product[]): Promise<SuggestionCard[]>;
}
```

这段接口说明三件事：

1. 视觉识别、自然语言筛选、建议生成被抽象成同一组能力。
2. `parseFilterQuery` 和 `generateSuggestions` 是可选方法，所以 Mock、纯视觉模型或文本模型可以按能力接入。
3. 控制器和业务服务只依赖 `AIProvider` 接口，不关心底层是 Mock、Ark、Ollama 还是 OpenAI-compatible。

### 2. 数据源为什么可替换

对应文件：`backend/src/data/sources/interface.ts`

```typescript
export interface SearchParams {
  keywords?: string[];
  category?: string;
  brand?: string;
  model?: string;
  color?: string;
  priceMin?: number;
  priceMax?: number;
  ratingMin?: number;
  salesMin?: number;
  storeType?: Product['store']['type'];
  limit?: number;
}

export interface DataSource {
  readonly name: string;
  search(params: SearchParams): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
}
```

这段接口把“商品从哪里来”和“业务如何检索”分开。Mock JSON 和 PostgreSQL 都实现 `DataSource`，后续如果接入合法平台 API 或搜索服务，也只需要实现同样的接口。

### 3. 控制器如何把 runtime 接进链路

对应文件：`backend/src/controllers/product.controller.ts`

```typescript
export const recognizeProduct: RequestHandler = async (req, res, next) => {
  try {
    const body = recognizeRequestSchema.parse(req.body);
    const dataSource = getDataSource(body.runtime?.dataSource);
    const recognitionService = new RecognitionService(dataSource);
    const visionProvider = createRuntimeProviderSelection(body.runtime?.vision);
    const result = await recognitionService.recognize(
      body.image,
      body.sessionId,
      visionProvider.provider,
      visionProvider.requestedMode,
      visionProvider.fallbackReason
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};
```

这段是后端工程分层的缩影：

1. `recognizeRequestSchema.parse` 先校验请求。
2. `getDataSource` 按 runtime 选择 Mock 或 PostgreSQL。
3. `createRuntimeProviderSelection` 按 runtime 选择 Mock 或 LLM。
4. 控制器不写识别、检索和统计细节，只调用 `RecognitionService`。

### 4. RecognitionService 如何编排 AI 和检索

对应文件：`backend/src/services/recognition.service.ts`

```typescript
const recognition = await recognizeWithFallback(
  image,
  provider,
  requestedMode,
  setupFallbackReason
);

const searchResult = await searchProductsWithScoring(
  this.dataSource,
  {
    keywords: attributes.keywords,
    category: attributes.category,
    brand: attributes.brand ?? undefined,
    color: attributes.color ?? undefined,
    limit: 50
  },
  { softAttributes: true }
);
```

这里体现了本项目的核心设计：AI 只输出结构化属性，商品结果必须通过 SearchService 召回、评分、过滤和放宽。`softAttributes: true` 表示视觉识别出的品牌、颜色等属性是强信号，但在结果不足时允许工程侧放宽，避免识别基本正确却商品列表为空。

### 5. SearchService 如何统一召回和解释

对应文件：`backend/src/services/search.service.ts`

```typescript
export interface ProductSearchResult {
  products: Product[];
  matches: ProductSearchMatch[];
  meta: {
    strategy: string;
    relaxed: boolean;
    relaxedFields: string[];
  };
}
```

`meta` 是前端“检索提示”的来源：

| 字段 | UI/讲解含义 |
|---|---|
| `strategy` | 当前使用完整条件还是放宽策略 |
| `relaxed` | 是否发生放宽 |
| `relaxedFields` | 放宽了哪些字段，比如品牌、型号、颜色 |

所以用户看到“已放宽部分检索条件”不是文案硬写，而是 SearchService 的真实检索元信息。
