# AI Pipeline 流程设计

## 2026-05-26 更新：本地 LLM/Mock 双模式

本地演示阶段新增按请求传入的 `runtime` 配置：

- `runtime.dataSource`：当前仅支持 `mock`。
- `runtime.vision`：图片识别链路，可选 `mock` 或 OpenAI-compatible `llm`。
- `runtime.text`：自然语言筛选与智能建议链路，可选 `mock` 或 OpenAI-compatible `llm`。

链路为：Flutter 设置面板 -> 后端 `createRuntimeProvider` -> LLM 结构化输出 -> Zod Schema 校验 -> 失败回退 Mock/规则/数据策略。

智能建议优先使用前端传入的当前 `products`，后端基于该集合统计最低价、平台数、官方店数量、销量、评分数量，再生成建议卡片。

> AI 拍照识物与智能比价购物助手 - AI任务编排流程

---

## 一、AI Pipeline 总览

| Pipeline | 输入 | AI任务 | 输出 |
|---------|------|--------|------|
| 商品识别 | 图片 | VLM识别 → 验证 → 修复 | 结构化属性 |
| 筛选解析 | 自然语言 | LLM意图识别 → 条件提取 | 筛选条件JSON |
| 建议生成 | 用户上下文 | LLM分析 → 建议生成 | 建议卡片列表 |
| 属性修正 | 原属性+修正文本 | LLM理解 → 属性更新 | 更新后属性 |

---

## 二、商品识别 Pipeline

### 2.1 流程图

```
用户拍照
    │
    ▼
图片预处理
    │ 压缩至 < 1MB
    │ Base64编码
    │ 转换为 JPEG
    ▼
VLM调用
    │ Model: doubao-vision
    │ Prompt: recognition_v1
    │ Temperature: 0.1
    │ Max Tokens: 500
    ▼
输出验证
    │ JSON Schema校验
    │ 字段完整性检查
    │ Confidence阈值检查
    │
    ├─通过─→ 返回属性
    │
    └─失败─→ 修复/重试
            │ 提取JSON片段
            │ 填充默认值
            │ 重试(最多2次)
            │
            ├─成功─→ 返回属性
            └─失败─→ 降级响应
                    │ category: "未知"
                    │ confidence: 0.3
                    │ 建议用户手动输入
                    ▼
商品检索（并行）
    │ Mock Source
    │ 搜索关键词匹配 / 同义词扩展 / 模糊召回
    │ 价格区间过滤
    │ 类目过滤
    ▼
结果聚合
    │ 去重
    │ 排序
    │
    ├──────────────────────┐
    │                      │
    ▼                      ▼
返回属性              建议生成（异步）
    │                      │
    ▼                      │
Flutter渲染              ▼
                         返回建议卡片
```

#### 2026-05-26 关键词召回补充

视觉 LLM 返回的 `keywords` 只作为召回线索，不要求与数据源中的标题、标签或类目完全一致。当前 Mock 检索链路会先做关键词归一化和同义词扩展，再用字符相似度做轻量模糊召回。结构化字段如 `category`、`brand`、`color` 仍作为更强约束，避免结果过宽。

示例：

- `智能手机`、`电话`、`iphone` 可召回 `手机` 类目。
- `笔记本电脑`、`laptop` 可召回 `电脑` 类目。
- `苹果` 可召回品牌 `Apple`。

#### 2026-05-28 检索策略更新：SearchService 召回 + 评分 + 硬过滤

商品检索已从单次字段匹配升级为 `SearchService` 两阶段流程：先召回候选，再评分和过滤。原因是外部商品数据集往往缺少 `keywords` 标签，LLM 返回的关键词也不保证与商品库字段完全一致。

推荐流程：

1. VLM 输出结构化属性和自然语言关键词。
2. 后端把 `title`、`category`、`brand`、`model`、`description`、`specifications`、`tags` 等字段构造成可搜索文本。
3. `SearchService` 根据类目、品牌、型号、颜色和关键词召回候选商品。
4. 按字段权重评分：标题最高，类目、品牌、型号次之，颜色和标签作为中等信号，描述和规格作为弱信号。
5. 只把用户明确表达的价格、评分、平台、店铺类型等条件作为硬过滤。
6. 如果结果过少，按 `brand + model + category + color`、`brand + category`、`category + keywords`、`keywords`、`category` 的顺序逐级放宽。
7. 返回商品列表时保留是否放宽约束，服务内部保留匹配原因，供前端后续解释结果来源。

该策略把视觉识别与自然语言筛选的输出都视为“检索意图”，避免因为单个关键词不一致导致无结果；同时通过硬过滤保留用户明确偏好，避免召回过宽。

### 2.2 各阶段详细说明

#### 图片预处理

```typescript
interface ImageProcessor {
  compress(image: Buffer, maxSizeMB: number): Buffer;
  encodeBase64(image: Buffer): string;
  convertToJPEG(image: Buffer): Buffer;
}

// 目标：压缩后 < 1MB，保证传输效率
```

#### VLM调用

```typescript
interface VLMRequest {
  image: string;           // Base64
  prompt: string;          // Prompt模板
  temperature: number;     // 0.1（低随机性）
  max_tokens: number;      // 500
}

// 火山引擎 API调用
const response = await volcengine.vision.analyze({
  model: 'doubao-vision',
  image: base64Image,
  prompt: promptTemplate,
  temperature: 0.1,
  max_tokens: 500
});
```

#### 输出验证

```typescript
interface OutputValidator {
  validateJSON(output: string): object;
  validateSchema(data: object, schema: JSONSchema): boolean;
  checkCompleteness(data: ProductAttributes): boolean;
  checkConfidence(data: ProductAttributes, threshold: number): boolean;
}

// JSON Schema验证
// 必需字段：category, keywords, confidence
// Confidence阈值：0.5
```

#### 修复策略

```typescript
interface OutputRepairer {
  extractJSONFragment(output: string): string | null;
  fillDefaults(data: object, schema: JSONSchema): object;
  retryWithSimplifiedPrompt(originalPrompt: string): string;
}

// 修复逻辑：
// 1. 尝试提取JSON片段（正则匹配 {...}）
// 2. 填充默认值（null字段填充）
// 3. 重试时简化Prompt（更明确的指令）
```

---

## 三、自然语言筛选 Pipeline

### 3.1 流程图

```
用户输入
    │ "1000元以内的黑色款，评价4.8分以上"
    ▼
意图识别
    │ Model: doubao-pro
    │ Prompt: intent_v1
    │ Temperature: 0.1
    │
    ├─筛选意图─→ 条件提取Pipeline
    │
    ├─搜索意图─→ 新搜索Pipeline
    │
    └─问答意图─→ QA Pipeline
    ▼
条件提取（筛选意图）
    │ Prompt: filter_v1
    │ Few-Shot: 3个示例
    │ Temperature: 0.1
    ▼
输出验证
    │ JSON Schema校验
    │ 数值范围校验（price: 0-99999）
    │ 评分范围校验（rating: 0-5）
    │
    ├─通过─→ 应用筛选
    │
    └─失败─→ 修复
            │ 提取有效条件
            │ 忽略无效条件
            ▼
应用筛选
    │ FilterService.apply(products, conditions)
    │ 价格过滤
    │ 颜色过滤
    │ 评分过滤
    │ 店铺类型过滤
    ▼
返回筛选结果
    │ products: []
    │ message: "为您筛选出15个商品"
    │ appliedConditions: {...}
    ▼
Flutter更新列表
```

### 3.2 意图识别逻辑

```typescript
interface IntentRecognition {
  type: 'filter' | 'search' | 'compare' | 'question' | 'unknown';
  confidence: number;
  details?: object;
}

// 意图分类：
// - filter: "1000元以内", "黑色款", "评价好"
// - search: "看看小米的手机", "换个品牌"
// - compare: "这两个有什么区别", "哪个更好"
// - question: "为什么这个贵", "正品吗"
// - unknown: 无法识别
```

### 3.3 条件提取示例

**输入**: "500到1000元之间的黑色或白色，销量1万以上"

**输出**:
```json
{
  "price": {
    "min": 500,
    "max": 1000
  },
  "color": ["黑色", "白色"],
  "sales": {
    "min": 10000
  }
}
```

---

## 四、智能建议 Pipeline

### 4.1 流程图

```
用户上下文
    │ 当前商品属性
    │ 当前商品列表
    │ 用户行为历史（点击记录）
    │ 已应用的筛选条件
    ▼
LLM分析
    │ Model: doubao-pro
    │ Prompt: suggestion_v1
    │ Temperature: 0.7（增加多样性）
    │
    ├─分析用户关注点
    │ 价格敏感？品牌偏好？评分偏好？
    │
    ├─识别潜在需求
    │ 查找低价？官方店？相似款？
    │
    └─生成建议卡片
    │ 3-5个卡片
    │ 按优先级排序
    ▼
输出验证
    │ JSON Schema校验
    │ 卡片数量检查（3-5）
    │ action类型校验
    │
    ├─通过─→ 返回建议
    │
    └─失败─→ 生成默认建议
            │ 通用建议卡片
            │ 价格排序、销量排序
            ▼
返回建议卡片
    │ cards: [...]
    │ Flutter渲染
```

### 4.2 建议卡片类型

| type | title示例 | action | params |
|------|----------|--------|--------|
| price_compare | "查看同款低价" | sort | { sortBy: "price", order: "asc" } |
| official_store | "只看官方/旗舰店" | filter | { store_types: ["official", "flagship"] } |
| similar_style | "相似风格推荐" | search | { strategy: "similar_style", category: "手机", keywords: ["手机"] } |
| attribute_filter | "筛选：颜色/品牌/尺码" | filter | { filters: [{ field: "color", value: "黑色" }] } |
| hot_pick | "热销爆款" | sort | { sortBy: "sales", order: "desc" } |
| high_rating | "优先看高评分" | filter | { ratingMin: 4.7 } |

### 4.3 上下文分析逻辑

```typescript
interface UserContext {
  currentAttributes: ProductAttributes;
  currentProducts: Product[];
  appliedFilters: FilterConditions;
  userBehavior: {
    clickedProducts: string[];
    sortBy: string;
    viewCount: number;
  };
}

// 分析逻辑：
// 1. 用户多次点击低价商品 → price_compare建议
// 2. 用户关注官方店铺 → official_store建议
// 3. 商品评分高但销量低 → hot_pick建议
```

### 4.3 当前 Mock 策略引擎

后端建议生成已采用策略列表模式：

```typescript
interface SuggestionStrategy {
  type: string;
  create(context: SuggestionContext): SuggestionCard | null;
}
```

当前策略：

| 策略 | 触发条件 | action | params |
|---|---|---|---|
| `broaden_search` | 当前商品为空 | `search` | `{}` |
| `price_compare` | 至少 2 个商品 | `sort` | `{ sortBy: "price", order: "asc" }` |
| `official_store` | 存在官方或旗舰店商品 | `filter` | `{ store_types: ["official", "flagship"] }` |
| `attribute_filter` | 当前结果存在可筛选的颜色、品牌或尺码 | `filter` | `{ filters: [{ field: "color", value: "黑色" }] }` |
| `similar_style` | 当前结果存在稳定类目 | `search` | `{ strategy: "similar_style", category: "手机", keywords: ["手机", "黑色"] }` |
| `hot_pick` | 存在销量数据 | `sort` | `{ sortBy: "sales", order: "desc" }` |
| `high_rating` | 存在 4.7 分以上商品 | `filter` | `{ ratingMin: 4.7 }` |
| `platform_compare` | 覆盖至少 2 个平台 | `sort` | `{ sortBy: "price", order: "asc", groupBy: "platform" }` |

策略输出统一按 `priority` 降序排序，并限制返回数量。LLM 模式下会把模型生成结果与规则策略去重合并，确保低价、官方/旗舰店、相似风格和属性筛选等可执行建议不会因为模型少返回字段而丢失。

PDF 示例中的“查看历史价格走势”当前不实现，因为本地 mock 数据没有历史价格时间序列；系统只使用当前价格和原价字段做静态比价，不编造历史走势。

---

## 五、属性修正 Pipeline

### 5.1 流程图

```
用户点击属性
    │ 点击"颜色: 蓝色"
    │
    ▼
修正对话框
    │ 用户输入: "深蓝色"
    │
    ▼
LLM理解修正意图
    │ Model: doubao-pro
    │ Prompt: correction_v1
    │ 输入: 原属性 + 修正文本
    │ Temperature: 0.1
    ▼
属性更新
    │ 解析用户意图
    │ 更新对应属性
    │ 保持其他属性不变
    ▼
输出验证
    │ 校验更新后的属性完整性
    │
    ├─通过─→ 重新检索商品
    │
    └─失败─→ 保持原属性
    ▼
重新检索
    │ SearchService.search(newAttributes)
    │ 返回更新后的商品列表
    ▼
Flutter更新显示
```

### 5.2 修正示例

**输入**:
- 原属性: `{ color: "蓝色" }`
- 用户修正: "改成深蓝色"

**输出**:
```json
{
  "color": "深蓝色"
}
```

---

## 六、容错与降级策略

### 6.1 重试策略

```typescript
interface RetryStrategy {
  maxRetries: number;       // 最多重试次数: 3
  retryDelay: number;       // 重试延迟: 2^attempt秒
  retryOn: ErrorType[];     // 重试触发条件: TimeoutError, RateLimitError
}

// 重试逻辑：
// 第1次失败 → 等待2秒 → 重试
// 第2次失败 → 等待4秒 → 重试
// 第3次失败 → 降级响应
```

### 6.2 降级响应

| Pipeline | 降级策略 |
|---------|---------|
| 商品识别 | 返回 `{ category: "未知", confidence: 0.3, suggestedCategories: ["手机", "服装"] }` |
| 筛选解析 | 返回 `{}`（空条件，不筛选） |
| 建议生成 | 返回默认建议卡片：价格排序、销量排序 |
| 属性修正 | 保持原属性不变 |

### 6.3 熔断器

```typescript
interface CircuitBreaker {
  failureThreshold: number;   // 失败阈值: 5次
  resetTimeout: number;       // 重置时间: 60秒
  state: 'closed' | 'open' | 'half-open';
}

// 状态转换：
// closed（正常） → 连续5次失败 → open（熔断）
// open（熔断） → 60秒后 → half-open（试探）
// half-open → 1次成功 → closed；1次失败 → open
```

---

## 七、并发处理

### 7.1 商品检索并行

```typescript
// 并行查询多个数据源
const results = await Promise.allSettled([
  mockSource.search(attributes),
  // taobaoSource.search(attributes),  // 预留
  // jdSource.search(attributes),      // 预留
]);

// 聚合结果，忽略失败的数据源
const products = results
  .filter(r => r.status === 'fulfilled')
  .flatMap(r => r.value);
```

### 7.2 建议生成异步

```typescript
// 识别完成后，异步生成建议
const attributes = await vlmRecognize(image);

// 立即返回识别结果
// 建议生成在后台进行，完成后推送
socket.emit('attributes', attributes);

// 异步生成建议
setTimeout(async () => {
  const suggestions = await generateSuggestions(context);
  socket.emit('suggestions', suggestions);
}, 0);
```

---

## 八、性能优化

### 8.1 缓存策略

| 缓存类型 | 缓存内容 | TTL |
|---------|---------|-----|
| 识别结果缓存 | 相似图片的识别结果 | 1小时 |
| 商品缓存 | 热门商品列表 | 30分钟 |
| 建议缓存 | 会话级建议卡片 | 会话结束 |

### 8.2 图片相似度判断

```typescript
// 使用图片哈希判断相似度
// 相似图片直接返回缓存的识别结果
const imageHash = calculateHash(imageBuffer);

const cachedResult = await redis.get(`recognition:${imageHash}`);
if (cachedResult) {
  return cachedResult;  // 节省VLM调用
}
```

---

## 九、监控与日志

### 9.1 AI调用日志

```typescript
interface AICallLog {
  timestamp: Date;
  pipeline: string;
  model: string;
  inputSize: number;
  outputSize: number;
  latency: number;
  success: boolean;
  retryCount: number;
}
```

### 9.2 关键指标监控

| 指标 | 目标 | 告警阈值 |
|-----|------|---------|
| VLM调用成功率 | > 95% | < 90% |
| LLM调用成功率 | > 95% | < 90% |
| 平均识别延迟 | < 5s | > 8s |
| JSON输出格式正确率 | > 90% | < 80% |
