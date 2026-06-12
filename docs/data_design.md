# 数据设计

> AI 拍照识物与智能比价购物助手 - 数据模型与模拟数据设计

---

## 当前实现状态（2026-05-23）

已新增 Mock 数据生成入口：

```bash
node scripts/generate_mock_data.mjs
```

当前输出：

- 文件：`data/mock_products.json`
- 数量：120 条商品
- 平台：`taobao`、`jd`、`pdd`，每个平台 40 条
- 类目：手机、电脑、鞋服、家电、数码、美妆
- 字段：与 `Product` 模型保持一致，包含平台、标题、类目、品牌、型号、价格、原价、颜色、图片 URL、销量、评分、店铺、扩展属性；`tags` 保留为空数组用于兼容历史 Schema，不再模拟不存在的标签

后续 P1 阶段将由 `MockDataSource` 读取该文件，并支持关键词、类目、品牌、价格、颜色等筛选。

### 2026-06-12 更新：识别型号参与软评分检索

`ProductAttributes.model` 是视觉识别输出的一等字段。拍照识别链路现在会将 `model` 与 `category`、`brand`、`color`、`keywords` 一起传入 `SearchService`。

拍照识别调用仍使用 `softAttributes: true`，因此 `model` 不会在初始识别结果中作为硬过滤条件，而是作为高权重软评分信号参与排序。这样可以让 `iPhone 15`、`MacBook Air` 等型号提升同款或近似商品的排序，同时避免视觉模型把型号识别错时直接返回空列表。

### 2026-05-26 外部数据集导入

新增 `scripts/import_kaggle_ecommerce.mjs`，用于将 Kaggle 电商数据集转换为当前 `Product` Schema。

处理流程：

1. 原始压缩包放在 `data/external/kaggle_ecommerce/archive.zip`。
2. 解压到 `data/processed/kaggle_ecommerce_raw/`。
3. 运行 `node scripts/import_kaggle_ecommerce.mjs`。
4. 脚本输出 `data/processed/imported_products.json`，并合并写入 `data/mock_products.json`。

当前导入结果：

- 现有 Mock 商品：120 条。
- Kaggle 导入商品：1000 条。
- 合并后商品：1120 条。
- 覆盖类目：鞋服、箱包、家居、美妆、饰品、数码、其他，并保留原有手机、电脑、家电类目。

隐私与仓库策略：

- `data/external/` 和 `data/processed/` 已加入 `.gitignore`，避免提交原始大数据和中间产物。
- `data/mock_products.json` 作为可运行演示数据保留在仓库中。

---

### 2026-05-28 Amazon Electronics 数据集导入

新增 `scripts/import_amazon_electronics.mjs`，用于将 `amazon_electronics` 数据集转换为当前 `Product` Schema，重点补充手机、电脑、耳机、智能手表、充电器、电视音响等电子商品。

处理流程：

1. 原始压缩包放在 `data/external/amazon_electronics/archive.zip`。
2. 解压到 `data/processed/amazon_electronics_raw/electronics_product.csv`。
3. 运行 `node scripts/import_amazon_electronics.mjs`。
4. 脚本输出 `data/processed/amazon_electronics_imported.json`，并合并写入 `data/mock_products.json`。

转换策略：

- `discount_price` / `actual_price` 以 INR 解析，并按 `INR_TO_CNY`（默认 0.087）换算为本地演示人民币价格；该价格来自公开样例数据换算，不代表淘宝、京东、拼多多实时价格。
- `name` 作为标题主来源，`image` 保留为商品图片 URL，`link`、原始评分、评论数和原始价格保存在 `attributes` 中。
- 数据集没有可直接使用的业务类目，脚本基于标题规则推断 `手机`、`手机配件`、`电脑`、`电脑配件`、`数码`、`数码配件`、`服饰配件`、`家电` 等；该规则只用于排除明显不合理的演示结果，避免配件类商品归入对应主品类目。
- 数据集没有真实商品标签字段，导入脚本不再生成 `热销`、`高评分`、`入门价位` 等模拟标签。
- 平台、店铺类型、销量使用稳定哈希补齐，保证重复导入结果稳定；这些字段只用于本地跨平台比价演示。
- 默认导入 2500 条，可用 `IMPORT_LIMIT` 调整。

当前导入结果：

- Amazon Electronics 导入商品：2500 条。
- 合并后 `data/mock_products.json` 商品总数：3620 条。
- 当前合并类目分布：手机 279、手机配件 340、电脑 157、电脑配件 165、数码 1192、数码配件 259、鞋服 827、服饰配件 11、家电 206，其余为箱包、家居、美妆、饰品等演示类目。
- 原始数据目录 `data/external/` 和中间结果 `data/processed/` 继续被 `.gitignore` 排除；仓库只保留转换脚本与演示用 `data/mock_products.json`。

---

## 一、数据模型定义

### 1.1 商品数据模型

```typescript
interface Product {
  id: string;                      // UUID
  platform: 'taobao' | 'jd' | 'pdd'; // 电商平台
  title: string;                   // 商品标题
  category: string;                // 类目
  brand: string | null;            // 品牌
  model: string | null;            // 型号
  price: number;                   // 当前价格
  original_price: number | null;   // 原价（如有折扣）
  color: string | null;            // 颜色
  size: string | null;             // 尺寸
  image_url: string;               // 商品图片URL
  product_url: string;             // 模拟购买链接URL
  sales: number;                   // 销量
  rating: number;                  // 评分（0-5）
  review_count: number;            // 评论数
  store: {
    name: string;                  // 店铺名称
    type: 'official' | 'flagship' | 'regular'; // 店铺类型
    rating: number;                // 店铺评分
  };
  tags: string[];                  // 保留兼容字段；当前演示数据不模拟不存在的标签
  attributes: Record<string, string>; // 其他属性
}
```

### 1.2 商品属性模型（VLM输出）

```typescript
interface ProductAttributes {
  category: string;                // 类目（必须）
  brand: string | null;            // 品牌
  model: string | null;            // 型号
  color: string | null;            // 颜色
  size: string | null;             // 尺寸
  price_range: {
    min: number;
    max: number;
  } | null;
  keywords: string[];              // 搜索关键词（必须）
  confidence: number;              // 识别置信度（必须）
}
```

### 1.3 筛选条件模型

```typescript
interface FilterConditions {
  price?: {
    min?: number;
    max?: number;
  };
  color?: string | string[];       // 支持多个颜色
  brand?: string;
  rating?: {
    min?: number;
  };
  sales?: {
    min?: number;
  };
  store_type?: 'official' | 'flagship' | 'regular';
}
```

### 1.4 建议卡片模型

```typescript
interface SuggestionCard {
  type: string;                    // 卡片类型
  title: string;                   // 标题
  description: string;             // 描述
  action: 'sort' | 'filter' | 'search';
  params: object;                  // 操作参数
  priority: number;                // 优先级（1-5）
}
```

### 1.5 会话模型

```typescript
interface Session {
  id: string;                      // 会话ID
  user_id?: string;                // 用户ID（预留）
  image_url: string;               // 上传的图片URL
  attributes: ProductAttributes;   // 识别结果
  products: Product[];             // 当前商品列表
  applied_filters: FilterConditions; // 已应用的筛选
  history: Message[];              // 对话历史
  created_at: Date;
  updated_at: Date;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
```

---

## 二、数据库Schema（Prisma）

```prisma
// prisma/schema.prisma

model Product {
  id            String   @id @default(uuid())
  platform      String
  title         String
  category      String
  brand         String?
  model         String?
  price         Float
  originalPrice Float?
  color         String?
  size          String?
  imageUrl      String
  sales         Int      @default(0)
  rating        Float    @default(0)
  reviewCount   Int      @default(0)
  storeName     String
  storeType     String   @default("regular")
  storeRating   Float    @default(0)
  tags          String[]
  attributes    Json
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([category, brand])
  @@index([price])
  @@index([rating])
  @@index([sales])
  @@index([platform])
}

model RecognitionSession {
  id            String   @id @default(uuid())
  userId        String?
  imageUrl      String
  attributes    Json
  products      Json
  appliedFilters Json?
  history       Json
  status        String   @default("active")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([createdAt])
}
```

---

## 三、模拟数据设计

### 3.1 商品类目与数据量

| 类目 | 品牌（示例） | 数据量 |
|-----|-------------|--------|
| 手机 | Apple、华为、小米、OPPO、vivo、三星 | 150条 |
| 电脑 | Apple、联想、华硕、戴尔、惠普 | 100条 |
| 服装 | Nike、Adidas、李宁、安踏、Uniqlo | 150条 |
| 家电 | 索尼、JBL、Anker、小米、华为 | 100条 |
| 美妆 | 欧莱雅、兰蔻、雅诗兰黛、SK-II | 80条 |
| 其他 | 耳机、充电器、键盘等混合 | 70条 |

**总计**：约 650 条商品数据

### 3.2 平台分布

| 平台 | 每类目数量 | 总计 |
|-----|----------|------|
| 淘宝 | ~40条/类目 | ~240条 |
| 京东 | ~30条/类目 | ~180条 |
| 拼多多 | ~20条/类目 | ~120条 |

### 3.3 价格分布策略

每个类目设置合理的价格区间：

| 类目 | 价格区间 |
|-----|---------|
| 手机 | 1000 - 15000 |
| 电脑 | 2000 - 30000 |
| 服装 | 50 - 2000 |
| 家电 | 50 - 5000 |
| 美妆 | 30 - 2000 |
| 其他 | 10 - 1000 |

### 3.4 店铺类型分布

| 店铺类型 | 占比 |
|---------|------|
| official（官方店） | 15% |
| flagship（旗舰店） | 25% |
| regular（普通店） | 60% |

---

## 四、数据生成脚本

### 4.1 商品模板定义

```typescript
// data/templates/product_templates.ts

const productTemplates = [
  // 手机类目
  { category: '手机', brand: 'Apple', models: ['iPhone 15', 'iPhone 15 Pro', 'iPhone 15 Pro Max'], colors: ['黑色', '白色', '蓝色', '原色钛金属'], priceRange: [5000, 15000] },
  { category: '手机', brand: '华为', models: ['Mate 60', 'Mate 60 Pro', 'P60'], colors: ['黑色', '白色', '金色'], priceRange: [3000, 9000] },
  { category: '手机', brand: '小米', models: ['14', '14 Pro', '14 Ultra'], colors: ['黑色', '白色', '绿色'], priceRange: [2000, 6000] },

  // 电脑类目
  { category: '电脑', brand: 'Apple', models: ['MacBook Air', 'MacBook Pro 14', 'MacBook Pro 16'], colors: ['银色', '深空灰'], priceRange: [8000, 30000] },
  { category: '电脑', brand: '联想', models: ['ThinkPad X1', 'ThinkPad T14', '小新Pro'], colors: ['黑色', '银色'], priceRange: [3000, 15000] },

  // 服装类目
  { category: '服装', brand: 'Nike', models: ['Air Force 1', 'Air Max', 'Dunk'], colors: ['白色', '黑色', '红色', '蓝色'], priceRange: [300, 1500] },
  { category: '服装', brand: 'Adidas', models: ['UltraBoost', 'Yeezy', 'Stan Smith'], colors: ['白色', '黑色', '灰色'], priceRange: [200, 2000] },

  // 更多类目...
];

const platforms = ['taobao', 'jd', 'pdd'];
const storeTypes = ['official', 'flagship', 'regular'];
```

### 4.2 数据生成函数

```typescript
// data/generator.ts

function generateProduct(template: ProductTemplate, platform: string): Product {
  const model = randomChoice(template.models);
  const color = randomChoice(template.colors);
  const basePrice = randomInRange(template.priceRange[0], template.priceRange[1]);
  const price = adjustByPlatform(basePrice, platform); // 不同平台略有差异

  const storeType = randomChoiceByWeight(['official', 'flagship', 'regular'], [0.15, 0.25, 0.6]);

  return {
    id: uuidv4(),
    platform,
    title: `${template.brand} ${model} ${color}`,
    category: template.category,
    brand: template.brand,
    model,
    price,
    originalPrice: price * 1.2, // 原价略高
    color,
    imageUrl: `https://placeholder.com/${template.category}/${template.brand}/${model}.jpg`,
    sales: randomInt(100, 100000),
    rating: randomFloat(4.0, 5.0),
    reviewCount: randomInt(50, 10000),
    store: {
      name: `${template.brand}${storeType === 'official' ? '官方店' : storeType === 'flagship' ? '旗舰店' : '专营店'}`,
      type: storeType,
      rating: randomFloat(4.5, 5.0)
    },
    tags: [], // 不模拟原始数据不存在的标签
    attributes: generateAttributes(template)
  };
}

function adjustByPlatform(basePrice: number, platform: string): number {
  // 淘宝略低，京东略高，拼多多最低
  const factor = { taobao: 0.95, jd: 1.05, pdd: 0.85 };
  return Math.round(basePrice * factor[platform]);
}
```

### 4.3 执行生成

```typescript
// scripts/generate_data.ts

async function generateAllProducts(): Promise<Product[]> {
  const products: Product[] = [];

  for (const template of productTemplates) {
    for (const platform of platforms) {
      // 每个模板每个平台生成多条
      const count = getTemplateCount(template.category, platform);
      for (let i = 0; i < count; i++) {
        products.push(generateProduct(template, platform));
      }
    }
  }

  return products;
}

// 保存到JSON文件
const products = await generateAllProducts();
fs.writeFileSync('data/mock_products.json', JSON.stringify(products, null, 2));
```

---

## 五、数据填充流程

```
1. 执行数据生成脚本
   → node scripts/generate_data.ts

2. 输出 mock_products.json
   → data/mock_products.json

3. 数据库填充
   → npx prisma db seed

4. 验证数据
   → 查询确认数据量和分布
```

---

## 六、数据源适配器设计

### 6.1 DataSource接口

```typescript
// backend/src/data/sources/interface.ts

interface DataSource {
  name: string;
  search(params: SearchParams): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
}

interface SearchParams {
  keywords: string[];
  category?: string;
  brand?: string;
  model?: string;
  color?: string;
  priceMin?: number;
  priceMax?: number;
  limit?: number;
}
```

### 6.2 Mock数据源实现

```typescript
// backend/src/data/sources/mock.source.ts

class MockDataSource implements DataSource {
  name = 'Mock';
  private products: Product[];

  constructor() {
    this.products = loadMockProducts();
  }

  async search(params: SearchParams): Promise<Product[]> {
    let filtered = [...this.products];

    // 关键词匹配
    if (params.keywords?.length > 0) {
      filtered = filtered.filter(p =>
        params.keywords.some(k =>
          p.title.includes(k) ||
          p.brand?.includes(k) ||
          p.model?.includes(k)
        )
      );
    }

    // 类目过滤
    if (params.category) {
      filtered = filtered.filter(p => p.category === params.category);
    }

    // 品牌过滤
    if (params.brand) {
      filtered = filtered.filter(p => p.brand === params.brand);
    }

    // 价格区间过滤
    if (params.priceMin) {
      filtered = filtered.filter(p => p.price >= params.priceMin);
    }
    if (params.priceMax) {
      filtered = filtered.filter(p => p.price <= params.priceMax);
    }

    // 限制返回数量
    return filtered.slice(0, params.limit || 50);
  }
}
```

### 2026-05-26 更新：关键词模糊召回

当前 MockDataSource 已从纯字面包含匹配升级为轻量模糊召回，以适配 LLM 视觉识别返回的自然语言关键词不一定与 Mock 数据完全一致的问题。

实现策略：

- 关键词归一化：去空格、转小写、去常见标点。
- 同义词扩展：如 `智能手机/电话/iphone` -> `手机`，`笔记本电脑/laptop` -> `电脑`，`苹果` -> `Apple`。
- 字符 bigram 相似度：当字面包含失败时，使用字符片段相似度做兜底召回。
- 精确筛选仍保留：`category`、`brand`、`color`、价格、评分、店铺类型仍按结构化字段过滤，避免召回过宽。

该方案用于本地 Mock 演示，只承担基础容错和明显异常结果过滤，不代表优秀召回能力。当前已补充类目词表护栏，集中维护主品类、配件类目、主品词和配件词；后续真实数据源仍可继续升级为独立搜索引擎、向量召回或商品知识库。

### 2026-05-28 更新：SearchService 召回 + 评分 + 硬过滤检索策略

真实商品数据集通常只有 `title`、`category`、`brand`、`description`、`specifications`、价格和图片，不一定提供 `keywords` 标签。因此后续检索不能依赖数据源自带关键词字段，而应把 LLM 识别结果中的 `keywords` 理解为用户意图和召回线索。

当前 SearchService 的规则匹配、同义词和放宽策略主要用于本地演示闭环、用户可解释性和异常结果防护。它不能替代生产级搜索召回；如果要提升真实召回质量，应继续接入向量召回、商品知识库和行为反馈。PostgreSQL 数据源已先补齐 `tsvector` 全文检索和 `pg_trgm` 模糊搜索，用于演示更合理的数据库候选召回。

已新增 `backend/src/services/search.service.ts`，目标架构：

```typescript
type SearchMatch = {
  product: Product;
  score: number;
  reasons: string[];
};

// SearchParams
//   -> buildQueryTerms()
//   -> recallCandidates()
//   -> scoreProduct()
//   -> applyHardFilters()
//   -> sortByScoreThenBusinessSignals()
```

可搜索文本应由商品自身字段构建，而不是要求数据集中必须存在 `keywords`：

- `title`：权重 5。
- `category`：权重 4。
- `brand`：权重 4。
- `model`：权重 4。
- `color`：权重 2。
- `description`：权重 1。
- `attributes/specifications`：权重 1。

检索分为两类约束：

- 硬过滤：只用于用户明确约束的条件，例如价格区间、最低评分、平台、店铺类型、只看官方店等。
- 软评分：视觉识别得到的品牌、类目、型号、颜色、关键词默认作为评分信号。只有置信度很高或用户显式确认时，才升级为硬过滤。

当结果过少时，采用逐级放宽策略：

1. `brand + model + category + color`
2. `brand + category`
3. `category + keywords`
4. `keywords`
5. `category`

接口层仍保持当前 `SearchParams`，内部由 `SearchService` 承担召回、评分、原因解释和放宽策略。当前 API 响应已返回 `search.strategy`、`search.relaxed` 和 `search.relaxedFields`；服务内部保留 `matches[].reasons`，后续前端需要更细解释时可以继续暴露。

接入范围：

- `POST /api/v1/product/search`：使用完整查询做硬过滤和评分，结果过少时逐级放宽。
- `POST /api/v1/product/recognize`：视觉识别属性默认作为软评分信号，价格、评分、店铺类型等仍作为硬过滤。
- `POST /api/v1/product/correct`：修正后的视觉属性走同一套软评分检索。
- `POST /api/v1/filter/parse`：自然语言筛选中的价格、评分、店铺类型等用户明确条件走硬过滤。

### 6.3 适配器工厂

```typescript
// backend/src/data/sources/factory.ts

class DataSourceFactory {
  private sources: Map<string, DataSource> = new Map();

  register(name: string, source: DataSource) {
    this.sources.set(name, source);
  }

  get(name: string): DataSource | undefined {
    return this.sources.get(name);
  }

  getAll(): DataSource[] {
    return Array.from(this.sources.values());
  }

  // 初始化默认数据源
  initDefaults() {
    this.register('mock', new MockDataSource());
    // 预留真实API适配器
    // this.register('taobao', new TaobaoDataSource());
    // this.register('jd', new JDDataSource());
  }
}
```

---

## 七、缓存设计

### 7.1 缓存策略

| 缓存键 | 内容 | TTL | 说明 |
|-------|------|-----|------|
| `product:hot:{category}` | 热门商品列表 | 30分钟 | 按类目缓存 |
| `recognition:{imageHash}` | 识别结果 | 1小时 | 相似图片复用 |
| `session:{sessionId}` | 会话数据 | 会话期间 | 用户会话上下文 |

### 7.2 Redis缓存实现

```typescript
// backend/src/data/cache/redis.ts

class RedisCache {
  async get(key: string): Promise<any | null>;
  async set(key: string, value: any, ttl?: number): Promise<void>;
  async del(key: string): Promise<void>;
}

// 商品缓存
async function cacheProducts(category: string, products: Product[]) {
  await redis.set(`product:hot:${category}`, JSON.stringify(products), 1800);
}

// 识别结果缓存
async function cacheRecognition(imageHash: string, attributes: ProductAttributes) {
  await redis.set(`recognition:${imageHash}`, JSON.stringify(attributes), 3600);
}
```

---

## 八、高效数据管理策略

### 8.1 当前本地 Demo 策略

- Mock 商品数据在服务启动后由 `MockDataSource` 读取，并交给 `ProductCatalog` 建立索引化目录，避免每次请求重复解析 JSON 或从全量数据做纯线性过滤。
- `ProductCatalog` 维护 `id`、类目、品牌、颜色和店铺类型索引；结构化条件先通过索引收窄候选集，再执行价格、评分、销量、型号和关键词匹配。
- `SearchService` 是检索统一入口，负责把视觉识别和自然语言筛选转换为召回、评分、硬过滤和排序，不让控制器直接遍历商品数据。
- 请求参数中的 `limit` 经 Zod 校验并限制最大 100，默认 50，避免单次请求返回过大列表。
- 商品识别、属性修正、自然语言筛选和建议生成共用同一套检索服务，避免多处维护过滤逻辑。

### 8.2 生产化演进策略

| 能力 | 方案 |
|-----|------|
| 商品主数据 | 已提供 `backend/sql/001_product_schema.sql`，包含 `products` 和 `recognition_sessions` 表 |
| 常用查询 | SQL 脚本已建立 `category + brand`、`price`、`rating`、`sales`、`platform`、`store_type` 等索引，匹配当前筛选条件 |
| 全文检索 | `products.search_vector` 使用 `to_tsvector('simple', searchable_text)` 写入，并建立 GIN 索引，承接标题、品牌、型号、类目和属性关键词召回 |
| 模糊搜索 | SQL 脚本启用 `pg_trgm`，并为 `searchable_text` 建立 GIN trigram 索引，作为拼写差异、英文短语和近似标题的兜底 |
| 关键词扩展 | `searchKeyword.service.ts` 统一维护同义词、短语拆分和类目词表扩展，Mock 与 PostgreSQL 数据源复用同一套召回预处理；扩展词只用于检索，不写回商品字段，不伪造原始数据标签 |
| 类目词表护栏 | `categoryLexicon.service.ts` 维护主品类、配件类目和常见意图词，SearchService 在评分前排除明显不合理的主品/配件结果 |
| 相似推荐 | 可在后续引入 embedding 向量，作为 SearchService 的候选召回方式之一 |
| 热点缓存 | Redis 已先用于分布式请求保护；后续可继续复用同一 Redis 部署缓存热门类目、识别结果、筛选结果摘要和会话上下文 |
| 数据导入 | 保持 `data/external/` 与 `data/processed/` 不提交，只提交合法转换脚本和演示数据 |

该策略保证“小数据 Demo”不牺牲未来扩展路径：本地使用内存数据源快速验证，生产接入数据库或搜索服务时仍复用 `DataSource` 与 `SearchService` 边界。

### 8.3 当前实现边界

- 已实现：索引化内存商品目录、统一检索服务、类目词表护栏、请求 `limit` 约束、PostgreSQL 建表与索引 SQL、全文检索、trigram 模糊搜索、`PostgresDataSource`、Mock 数据导入 PostgreSQL 脚本。
- 默认仍使用 `DATA_SOURCE=mock`，保证评委无需安装 PostgreSQL 也能快速试用。
- 设置 `DATA_SOURCE=postgres` 或请求体 `runtime.dataSource=postgres` 后，后端通过 PostgreSQL 查询商品。

导入 Mock 商品到 PostgreSQL：

```bash
cd backend
npm run db:import:mock
```

如果本地数据库已经建过旧版表，需要先重新执行 `backend/sql/001_product_schema.sql`，让 `products.search_vector` 和全文索引生效，然后再重新导入 Mock 商品。

运行时切换：

```env
DATA_SOURCE=mock
# 或
DATA_SOURCE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/product_ai
```
