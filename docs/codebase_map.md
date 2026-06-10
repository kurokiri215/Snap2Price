# 文件结构与代码功能详解

> 本文按当前真实仓库结构解释主要目录和文件职责，适合第一次读代码、答辩前准备和后续维护。

---

## 一、根目录

| 路径 | 说明 |
|---|---|
| `README.md` | 项目入口，包含功能概览、快速启动、PostgreSQL/Redis 配置、Web/Android 启动命令 |
| `AGENTS.md` | AI 开发规则，规定文档驱动、禁止端侧 AI、禁止爬虫、Flutter 命令边界 |
| `data/mock_products.json` | 当前演示商品数据，默认 Mock 数据源读取它 |
| `scripts/` | 外部样例数据转换与 Mock 数据生成脚本 |
| `backend/` | Node.js + TypeScript + Express 后端 |
| `flutter_app/` | Flutter Web / Android 客户端 |
| `docs/` | 设计、运行、验收、答辩和开发文档 |

---

## 二、后端目录

```text
backend/
├── src/
│   ├── ai/
│   ├── config/
│   ├── controllers/
│   ├── data/
│   ├── errors/
│   ├── infrastructure/
│   ├── middleware/
│   ├── routes/
│   ├── schemas/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── index.ts
│   └── server.ts
├── tests/
├── sql/
└── scripts/
```

### 1. 启动与 Express 配置

| 文件 | 说明 |
|---|---|
| `backend/src/index.ts` | 后端进程入口，启动 Express 服务 |
| `backend/src/server.ts` | 创建 Express app，注册中间件、路由、错误处理 |
| `backend/src/config/env.ts` | 读取端口、数据源、Redis、AI provider 等环境变量 |
| `backend/src/config/logger.ts` | 日志封装 |

### 2. 路由层

| 文件 | 说明 |
|---|---|
| `routes/index.ts` | 聚合所有 `/api/v1` 路由 |
| `routes/health.routes.ts` | 健康检查 |
| `routes/config.routes.ts` | 返回客户端可选配置项 |
| `routes/product.routes.ts` | 商品识别、搜索、排序、属性修正 |
| `routes/filter.routes.ts` | 自然语言筛选解析 |
| `routes/suggestion.routes.ts` | 智能建议卡片生成 |

### 3. 控制器层

| 文件 | 说明 |
|---|---|
| `controllers/product.controller.ts` | `/product/recognize`、`/product/search`、`/product/sort`、`/product/correct` |
| `controllers/filter.controller.ts` | `/filter/parse`，解析自然语言并返回筛选结果 |
| `controllers/suggestion.controller.ts` | `/suggestion/generate`，生成建议卡片 |

控制器只做请求校验、runtime 读取、服务调用和统一响应，不把复杂业务逻辑写在控制器里。

### 4. 业务服务层

| 文件 | 说明 |
|---|---|
| `services/recognition.service.ts` | 识别主链路：AI/Mock 识别 -> SearchService 检索 -> stats |
| `services/search.service.ts` | 商品检索统一入口：召回、评分、硬过滤、逐级放宽、解释信息 |
| `services/searchKeyword.service.ts` | 搜索关键词归一化、同义词扩展、短语拆分 |
| `services/categoryLexicon.service.ts` | 类目词表护栏，区分主品和配件 |
| `services/filter.service.ts` | 自然语言筛选解析，LLM 失败时规则回退 |
| `services/suggestion.service.ts` | 建议卡片策略生成、LLM 补充、去重合并 |
| `services/productStats.service.ts` | 计算最低价、均价、平台分布、商品数 |
| `services/sort.service.ts` | 当前商品列表排序 |
| `services/correction.service.ts` | 属性修正后重建识别属性和关键词 |

### 5. AI Provider 层

```text
backend/src/ai/
├── prompts.ts
└── providers/
    ├── types.ts
    ├── factory.ts
    ├── runtime.ts
    ├── mock.provider.ts
    ├── llm.provider.ts
    └── volcengine.provider.ts
```

| 文件 | 说明 |
|---|---|
| `prompts.ts` | 视觉识别、筛选解析、建议生成的 Prompt 模板 |
| `providers/types.ts` | AIProvider 接口 |
| `providers/factory.ts` | 根据配置创建 provider |
| `providers/runtime.ts` | 根据请求 runtime 创建视觉/文本 provider |
| `providers/mock.provider.ts` | 无密钥演示和失败回退 |
| `providers/llm.provider.ts` | OpenAI-compatible、Volcengine Ark、Ollama native 调用 |
| `providers/volcengine.provider.ts` | 旧式独立 Volcengine client 预留 |

### 6. 数据源层

```text
backend/src/data/
├── productCatalog.ts
└── sources/
    ├── interface.ts
    ├── factory.ts
    ├── mock.source.ts
    └── postgres.source.ts
```

| 文件 | 说明 |
|---|---|
| `productCatalog.ts` | Mock 商品内存索引，维护类目、品牌、颜色、店铺类型等索引 |
| `sources/interface.ts` | DataSource 抽象接口 |
| `sources/factory.ts` | 根据 `DATA_SOURCE` 或 runtime 选择数据源 |
| `sources/mock.source.ts` | 读取 `data/mock_products.json` 并调用 ProductCatalog |
| `sources/postgres.source.ts` | PostgreSQL 查询、全文检索、trigram 模糊搜索、排序 |

### 7. Schema 与类型

| 文件 | 说明 |
|---|---|
| `schemas/product.ts` | Product、ProductAttributes、FilterConditions、SuggestionCard 等核心 Schema |
| `schemas/request.ts` | RuntimeConfig、请求体 Schema |
| `types/api.ts` | API 通用类型 |
| `utils/apiResponse.ts` | `{ success: true, data }` 和错误响应封装 |

### 8. 中间件与基础设施

| 文件 | 说明 |
|---|---|
| `middleware/requestGuards.ts` | 请求限流、并发闸门、识别接口特殊保护 |
| `middleware/requestGuardStores.ts` | memory / redis 计数存储 |
| `infrastructure/redisRespClient.ts` | 轻量 Redis RESP 客户端 |
| `middleware/errorHandler.ts` | 统一错误处理 |
| `middleware/notFound.ts` | 404 处理 |
| `errors/appError.ts` | 稳定错误码和业务异常 |

### 9. 数据库与导入

| 文件 | 说明 |
|---|---|
| `backend/sql/001_product_schema.sql` | PostgreSQL 建表、索引、`pg_trgm`、`tsvector` |
| `backend/scripts/import_mock_products_to_postgres.mjs` | 将 `data/mock_products.json` 导入 PostgreSQL |

### 10. 后端测试

| 文件 | 说明 |
|---|---|
| `tests/health.test.ts` | 健康检查 |
| `tests/product.test.ts` | 识别、搜索、召回 |
| `tests/filter.test.ts` | 自然语言筛选 |
| `tests/suggestion.test.ts` | 建议卡片生成 |
| `tests/search.test.ts` | SearchService 行为 |
| `tests/categoryLexicon.test.ts` | 类目词表护栏 |
| `tests/productCatalog.test.ts` | 内存索引商品目录 |
| `tests/requestGuards.test.ts` | 限流和并发保护 |
| `tests/config.test.ts` | 配置选项 |

---

## 三、Flutter 客户端

当前主要代码集中在：

```text
flutter_app/lib/main.dart
```

这是评审 Demo 阶段的单文件实现，便于快速查看完整前端链路。主要类和职责如下。

| 类/区域 | 说明 |
|---|---|
| `Snap2PriceApp` | MaterialApp 入口和主题 |
| `HomePage` / `_HomePageState` | 页面主状态，管理图片、识别结果、商品、建议卡、筛选条件、运行时配置 |
| `_openRuntimeSettings` | 配置主后端 API 地址、Mock/LLM、Mock/PostgreSQL、LLM Base URL、API key、模型名 |
| `_pickImage` | 调用 image_picker 选择图片或拍照 |
| `_recognize` | 调用 `/product/recognize`，再生成建议卡 |
| `_applyNaturalFilter` | 调用 `/filter/parse`，更新自然语言筛选基准 |
| `_correctAttribute` | 属性修正后调用 `/product/correct` 并重新生成建议卡 |
| `_applySuggestion` | 执行建议卡的 sort/filter/search 动作 |
| `_ResultPanel` | 结果区，展示建议卡、比价统计、检索提示、商品列表 |
| `_SuggestionCard` | 建议卡 UI，显示已应用/未应用状态 |
| `_ProductTile` | 可展开商品卡片 |
| `_ProductDetails` | 展开后的商品详情和匹配说明 |
| `ApiClient` | 封装 HTTP API 调用，默认读取 `API_BASE_URL`，也支持 Settings 中的运行时地址覆盖 |
| `Product`, `RecognitionData`, `SuggestionCardData` 等 | 前端响应模型解析 |

### Flutter 重要交互链路

```text
选择图片
-> _pickImage
-> _recognize
-> ApiClient.recognize
-> ApiClient.generateSuggestions
-> _ResultPanel 展示
-> 点击建议卡 _applySuggestion
-> 输入自然语言 _applyNaturalFilter
-> 点击属性 _correctAttribute
```

### Android 与 Web 地址区别

`API_BASE_URL` 是首次启动默认主后端地址；App 启动后可在 `Settings -> Configure runtime -> Backend API base URL` 修改并持久保存。

| 运行目标 | 推荐主后端地址 |
|---|---|
| Flutter Web / Windows 主机 | `http://localhost:3000/api/v1` |
| Android 模拟器 | `http://10.0.2.2:3000/api/v1` |
| Android 真机 | `http://<电脑局域网IP>:3000/api/v1` |

---

## 四、数据与脚本

| 文件 | 说明 |
|---|---|
| `scripts/generate_mock_data.mjs` | 生成基础 Mock 商品数据 |
| `scripts/import_amazon_electronics.mjs` | 转换 Amazon Electronics 样例数据 |
| `scripts/import_kaggle_ecommerce.mjs` | 转换 Kaggle 电商样例数据 |
| `data/mock_products.json` | 当前演示数据主文件 |

注意：`data/external/` 和 `data/processed/` 不提交仓库，只保留转换脚本和最终演示 JSON。

---

## 五、文档目录阅读建议

| 目标 | 推荐文档 |
|---|---|
| 先跑起来 | `README.md`, `docs/demo_runbook.md`, `docs/environment_setup.md` |
| 理解整体架构 | `docs/module_architecture_guide.md`, `docs/review_architecture.md`, `docs/architecture.md` |
| 理解筛选和建议卡 | `docs/filter_and_suggestion_card_design.md`, `docs/ai_pipeline.md` |
| 理解代码文件 | `docs/codebase_map.md`, `docs/project_review_guide.md` |
| 理解 API | `docs/api_design.md`, `docs/api_examples.md`, `docs/openapi.yaml` |
| 理解数据 | `docs/data_design.md`, `backend/sql/001_product_schema.sql` |
| 准备答辩 | `docs/project_review_guide.md`, `docs/review_optimization_plan.md`, `docs/ai_coding_summary.md` |

---

## 六、读代码顺序

建议按链路读，不要从文件树随机打开：

1. `flutter_app/lib/main.dart`：从 `_recognize` 看前端如何发起识别。
2. `backend/src/routes/product.routes.ts`：看识别接口路由。
3. `backend/src/controllers/product.controller.ts`：看请求校验和服务调用。
4. `backend/src/services/recognition.service.ts`：看 AI/Mock 识别和检索编排。
5. `backend/src/services/search.service.ts`：看召回、评分、硬过滤和放宽。
6. `backend/src/data/sources/mock.source.ts` 与 `postgres.source.ts`：看两种数据源实现。
7. `backend/src/services/suggestion.service.ts`：看建议卡生成。
8. 回到 `flutter_app/lib/main.dart` 的 `_applySuggestion` 和 `_applyNaturalFilter`：看用户操作如何改变当前结果。

---

## 七、当前结构的边界

1. Flutter 目前为了 Demo 交付集中在单文件，后续生产化可拆分为 `api/`、`models/`、`widgets/`、`features/`。
2. Mock 数据和公开样例数据用于演示，不代表真实电商库存或实时价格。
3. 当前规则召回用于演示闭环和异常结果护栏，不应被描述为生产级优秀召回。
4. 真正生产级召回应继续接入搜索服务、向量召回、商品知识库和用户行为反馈。

---

## 八、结合代码片段读文件

### 1. 从 Flutter 识别入口开始

文件：`flutter_app/lib/main.dart`

```dart
Future<void> _recognize() async {
  if (_selectedImageBase64 == null) {
    setState(() {
      _error = '请先选择图片或拍照';
    });
    return;
  }

  await _run(() async {
    final runtime = _runtimeConfig();
    final result = await _api.recognize(_selectedImageBase64!, runtime);
    final suggestions = await _api.generateSuggestions(
      products: result.products,
      runtime: runtime,
    );
    setState(() {
      _recognition = result;
      _products = result.products;
      _suggestionBaseProducts = result.products;
      _suggestions = suggestions;
    });
  });
}
```

读这段时关注三件事：

1. Flutter 把图片转成 base64 后交给后端。
2. 识别和建议生成是两个 API 调用。
3. 建议卡片基于 `result.products`，不是前端硬编码。

### 2. API Client 如何对应后端接口

文件：`flutter_app/lib/main.dart`

```dart
class ApiClient {
  Future<RecognitionData> recognize(
    String imageBase64,
    RuntimeConfigData runtime,
  ) async {
    final json = await _post('/product/recognize', {
      'image': imageBase64,
      'runtime': runtime.toJson(),
    });
    return RecognitionData.fromJson(json['data'] as Map<String, dynamic>);
  }
}
```

这类方法是前后端契约的前端入口。要查某个功能从 UI 到后端怎么走，可以先搜 `ApiClient` 中对应方法，再去 `backend/src/routes` 找同名路径。

### 3. 后端路由如何挂到控制器

文件：`backend/src/routes/product.routes.ts`

```typescript
productRouter.post('/product/recognize', recognizeProduct);
productRouter.post('/product/search', searchProducts);
productRouter.post('/product/sort', sortProducts);
productRouter.post('/product/correct', correctProduct);
```

路由层只负责“URL 到控制器”的映射。真正逻辑在 `controllers` 和 `services`。

### 4. 控制器如何保持轻量

文件：`backend/src/controllers/product.controller.ts`

```typescript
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
```

控制器的职责边界很清楚：

1. Schema 校验。
2. 按 runtime 选择数据源和 AI provider。
3. 调用业务服务。
4. 返回统一响应。

如果你在控制器里看到复杂排序、过滤或建议生成逻辑，通常就说明职责开始混乱；当前项目把这些逻辑放在 `services/`。

### 5. RecognitionService 是主链路编排点

文件：`backend/src/services/recognition.service.ts`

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

这个文件适合用来理解“AI 输出如何进入数据检索”。`recognizeWithFallback` 负责模型失败回退，`searchProductsWithScoring` 负责商品候选和排序。

### 6. SearchService 是检索逻辑集中地

文件：`backend/src/services/search.service.ts`

```typescript
const effectiveParams = applyKeywordIntentFilters(params);
const candidates = await dataSource.search(buildCandidateParams(effectiveParams));
const hardFiltered = applyCategoryLexiconGuard(
  applyHardFilters(candidates, hardParams),
  effectiveParams
);
const scored = scoreProducts(hardFiltered, effectiveParams);
```

读 SearchService 时建议按这个顺序：

1. `applyKeywordIntentFilters`：从关键词推断类目或品牌。
2. `dataSource.search`：从 Mock 或 PostgreSQL 召回候选。
3. `applyHardFilters`：执行用户明确条件。
4. `applyCategoryLexiconGuard`：排除明显主品/配件错配。
5. `scoreProducts`：按字段权重打分排序。

### 7. 建议卡片的扩展入口

文件：`backend/src/services/suggestion.service.ts`

```typescript
interface SuggestionStrategy {
  readonly type: string;
  create(context: SuggestionContext): SuggestionCard | null;
}

const strategies: SuggestionStrategy[] = [
  // price_compare / official_store / attribute_filter / hot_pick ...
];
```

新增建议卡优先改这里。前端已经能识别 `sort`、`filter`、`search` 三类动作，所以大多数新增卡片只需要新增策略对象，不需要新增页面。

### 8. 前端卡片执行入口

文件：`flutter_app/lib/main.dart`

```dart
Future<void> _applySuggestion(SuggestionCardData suggestion) async {
  final suggestionId = _suggestionIdentity(suggestion);
  final actionBaseProducts = _suggestionActionBaseProducts();

  if (_activeSuggestionId == suggestionId) {
    setState(() {
      _products = actionBaseProducts;
      _activeSuggestionId = null;
      _activeSuggestionConditions = null;
      _conditions = _combinedConditions();
    });
    return;
  }

  if (suggestion.action == 'sort') {
    // 调后端排序
  }

  if (suggestion.action == 'filter') {
    // 在当前基准结果集上本地过滤
  }

  if (suggestion.action == 'search') {
    // 在当前基准结果集上按类目/颜色收窄
  }
}
```

这里是理解 UI 行为的关键：卡片不是重新识别，也不是重新生成建议，而是在当前结果集上执行一个明确动作。

---

## 九、推荐调试定位方式

| 问题 | 优先查看 |
|---|---|
| 识别接口报错 | `product.controller.ts` -> `recognition.service.ts` -> AI provider |
| 商品召回不合理 | `search.service.ts` -> `searchKeyword.service.ts` -> `categoryLexicon.service.ts` |
| Mock 和 PostgreSQL 结果不一致 | `mock.source.ts` 与 `postgres.source.ts` |
| 建议卡数量或文案不对 | `suggestion.service.ts` |
| 点击卡片后数量跳变 | Flutter `_applySuggestion` 和 `_suggestionActionBaseProducts` |
| 自然语言条件没有生效 | `filter.service.ts` 和 `filter.controller.ts` |
| Redis 连接或限流异常 | `requestGuards.ts`、`requestGuardStores.ts`、`redisRespClient.ts` |
