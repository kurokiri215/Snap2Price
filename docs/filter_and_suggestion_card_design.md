# 筛选机制与可扩展建议卡片设计

> 本文专门解释“自然语言筛选如何工作”“建议卡片如何生成和执行”“如何新增卡片类型”。适合验收、答辩和后续开发前阅读。

---

## 一、两个入口，一套结果集

当前用户可以通过两个入口改变商品结果：

| 入口 | 触发方式 | 作用范围 |
|---|---|---|
| 自然语言筛选 | 用户输入“3000 元以内，评分 4.5 以上” | 基于最近一次识别/属性修正结果重新形成筛选基准 |
| 建议卡片 | 点击“只看官方/旗舰店”“低价优先”等卡片 | 在当前基准结果集上筛选、排序或收窄 |

关键规则：

1. 建议卡片只在“识别并检索完成”或“属性修正后重新检索完成”时生成。
2. 自然语言筛选不会生成新卡片。
3. 点击卡片不会重新生成新卡片。
4. 卡片执行只作用在当前基准结果集，不重新全库搜索。
5. 自然语言筛选和卡片可以并列生效。
6. 卡片之间采用单卡片生效模型：点击第二张卡片会替换上一张卡片效果。
7. 重复点击当前卡片会取消卡片效果。

---

## 二、前端状态模型

Flutter 中与筛选和卡片有关的核心状态：

| 状态 | 含义 |
|---|---|
| `_products` | 当前实际展示的商品 |
| `_suggestionBaseProducts` | 最近一次识别或属性修正得到的原始商品集 |
| `_naturalFilterProducts` | 当前自然语言筛选后的商品集 |
| `_suggestions` | 当前识别上下文下生成的卡片 |
| `_activeSuggestionId` | 当前生效卡片的唯一指纹 |
| `_naturalFilterConditions` | 自然语言筛选条件 |
| `_activeSuggestionConditions` | 当前卡片条件 |
| `_conditions` | UI 上展示的合并条件 |

基准选择逻辑：

```text
如果没有自然语言筛选：
  卡片作用于 _suggestionBaseProducts

如果已有自然语言筛选：
  卡片作用于 _naturalFilterProducts
```

这保证“自然语言筛选”和“建议卡片”并列生效，而不是互相覆盖。

---

## 三、自然语言筛选流程

```mermaid
sequenceDiagram
  participant U as 用户
  participant F as Flutter
  participant B as Backend
  participant AI as Text AI / Rule Parser
  participant S as SearchService

  U->>F: 输入筛选语句
  F->>B: POST /filter/parse<br/>query + base + runtime
  B->>AI: 解析为 FilterConditions
  AI-->>B: price / rating / brand / color / store_type
  B->>S: base attributes + filter conditions
  S-->>B: products + stats + search meta
  B-->>F: conditions + products + stats
  F->>F: 更新 _naturalFilterProducts<br/>清空 active suggestion
```

自然语言筛选适合表达明确偏好：

| 用户表达 | 结构化条件 |
|---|---|
| `3000 元以内` | `price.max = 3000` |
| `评分 4.5 以上` | `rating.min = 4.5` |
| `只看官方店` | `store_type = official` |
| `黑色 Apple` | `color = 黑色`, `brand = Apple` |

明确条件走硬过滤，不应为了召回数量强行放宽价格、评分或店铺类型。

---

## 四、建议卡片生成流程

```mermaid
flowchart TD
  Products["当前识别/属性修正后的 products"] --> Stats["统计价格、平台、销量、评分、店铺类型、属性分布"]
  Stats --> Rule["规则策略生成候选卡片"]
  Products --> LLM["可选 Text LLM 生成补充建议"]
  Rule --> Merge["去重、归一化、排序"]
  LLM --> Merge
  Merge --> Cards["返回 3-5 张 SuggestionCard"]
```

后端实现位置：

| 文件 | 职责 |
|---|---|
| `backend/src/services/suggestion.service.ts` | 生成和合并建议卡片 |
| `backend/src/controllers/suggestion.controller.ts` | 接收当前 products/runtime，返回卡片 |
| `backend/src/schemas/product.ts` | 校验 SuggestionCard 结构 |

卡片必须基于当前商品集合统计，不硬编码价格结论。

---

## 五、建议卡片数据结构

卡片核心结构：

```typescript
type SuggestionCard = {
  title: string;
  description: string;
  action: 'sort' | 'filter' | 'search';
  params: Record<string, unknown>;
};
```

`params` 不是任意对象，后端使用按 `action` 区分的 Schema 校验：

| action | 合法 params 字段 |
|---|---|
| `sort` | `sortBy: "price" | "sales" | "rating" | "comprehensive"`；`order: "asc" | "desc"`；可选 `groupBy: "platform"` |
| `filter` | `store_types` / `store_type`、`ratingMin`、`filters: [{ field: "brand" | "color" | "size" | "category", value: string }]`，至少包含一种过滤条件 |
| `search` | 可选 `strategy: "similar_style" | "broaden_search"`、`category`、`color`、`keywords`、`limit`；空对象只用于放宽搜索/无结果恢复 |

如果 LLM 返回 `sort + store_types`、`filter + sortBy`、`search + ratingMin` 这类错配结构，后端会在合并前丢弃该卡片，并保留规则策略卡片作为兜底。

当前前端执行三类动作：

| action | 语义 | 常见 params |
|---|---|---|
| `sort` | 对当前基准商品集排序 | `{ sortBy: "price", order: "asc" }` |
| `filter` | 对当前基准商品集过滤 | `{ store_type: "official" }`, `{ ratingMin: 4.5 }`, `{ filters: [...] }` |
| `search` | 在当前基准商品集上按属性收窄 | `{ category: "手机配件" }`, `{ color: "黑色" }` |

当前设计刻意不让卡片随意重新全库搜索，避免卡片文案中“当前结果有 16 个”点击后变成另一个全集口径。

---

## 六、卡片应用与取消

点击卡片时，前端会生成一个卡片指纹：

```text
action | title | jsonEncode(params)
```

执行规则：

| 用户操作 | 结果 |
|---|---|
| 点击未应用卡片 | 应用该卡片，更新 `_products`、`_stats`、`_activeSuggestionId` |
| 点击另一张卡片 | 在当前自然语言基准上替换上一张卡片效果 |
| 再次点击当前卡片 | 取消卡片，恢复到自然语言筛选基准或识别基准 |
| 重新识别 | 清空自然语言条件和卡片状态，生成新卡片 |
| 属性修正 | 重新检索并生成新卡片 |
| 自然语言筛选 | 保留卡片列表，但清空当前卡片应用状态 |

UI 区分：

| 状态 | UI 表现 |
|---|---|
| 未应用 | “点击筛选/排序/收窄” |
| 已应用 | “已应用筛选/排序/收窄”，高亮边框和底色 |

---

## 七、如何新增一张可扩展卡片

### 1. 后端新增策略

在 `backend/src/services/suggestion.service.ts` 中新增策略逻辑，返回统一卡片结构。

示例：新增“优先看高销量官方店”。

```typescript
{
  title: '高销量官方店优先',
  description: `当前结果中有 ${count} 个官方/旗舰店商品，可按销量优先查看`,
  action: 'filter',
  params: {
    store_types: ['official', 'flagship']
  }
}
```

如果只是筛选或排序，优先复用现有 action，不新增前端动作。

### 2. 扩展 Schema

如果 params 中引入新字段，要确认 `SuggestionCard` Schema 接受该字段，或者在前端执行前做归一化处理。

### 3. 前端执行

优先使用已有执行路径：

| 需求 | 复用方式 |
|---|---|
| 价格、销量、评分排序 | `action=sort` |
| 店铺类型、评分、属性过滤 | `action=filter` |
| 类目/颜色等收窄 | `action=search` |

只有当出现全新的动作类型，才需要扩展 `_applySuggestion` 和 `_SuggestionCard._actionLabel`。

### 4. 测试与验收

新增卡片后至少验证：

1. 卡片文案数量和点击后结果数量口径一致。
2. 自然语言筛选后点击卡片，仍在自然语言结果集上执行。
3. 第二张卡片会替换第一张卡片。
4. 重复点击当前卡片能取消应用。
5. 属性修正后会重新生成卡片。

---

## 八、设计边界

当前建议卡片不是个性化推荐系统，也不是生产级搜索召回系统。它的定位是：

1. 把当前商品集合中的可操作机会显式展示给用户。
2. 用稳定规则保证演示链路可解释、可复现。
3. 在 LLM 可用时允许模型补充文案和策略，但不让 LLM 单独决定价格统计或硬过滤结果。

后续要做生产级推荐，可继续引入：

| 能力 | 接入位置 |
|---|---|
| 用户行为反馈 | SuggestionService 排序权重 |
| 向量召回 | SearchService 候选召回 |
| 商品知识库 | SearchService 类目/品牌/型号理解 |
| 独立搜索服务 | DataSource 或 SearchBackend adapter |
| A/B 测试 | SuggestionStrategy 配置层 |

---

## 九、答辩讲解口径

可以这样解释：

> 自然语言筛选和建议卡片不是两套互相覆盖的逻辑。自然语言筛选形成当前用户偏好的基准结果集，建议卡片是在这个基准上继续做可解释的筛选、排序或收窄。卡片只在识别或属性修正后生成，点击卡片不会重新全库搜索，因此卡片显示数量、点击结果数量和用户理解保持一致。新增卡片时只要返回统一的 action 和 params，就能复用现有前端执行逻辑。

---

## 十、结合代码理解筛选和卡片

### 1. 识别完成后才生成卡片

对应文件：`flutter_app/lib/main.dart`

```dart
final result = await _api.recognize(_selectedImageBase64!, runtime);
final suggestions = await _api.generateSuggestions(
  products: result.products,
  runtime: runtime,
);
setState(() {
  _recognition = result;
  _products = result.products;
  _suggestionBaseProducts = result.products;
  _naturalFilterProducts = const [];
  _suggestions = suggestions;
  _activeSuggestionId = null;
  _naturalFilterConditions = null;
  _activeSuggestionConditions = null;
  _conditions = null;
});
```

这段代码说明：

1. 卡片生成依赖 `result.products`，也就是最近一次识别检索结果。
2. `_suggestionBaseProducts` 保存识别后的基准结果集。
3. 重新识别会清空自然语言筛选和卡片应用状态。

### 2. 自然语言筛选只更新筛选基准，不重新生成卡片

对应文件：`flutter_app/lib/main.dart`

```dart
final result = await _api.parseFilter(
  _filterController.text,
  base: _filterBase(),
  runtime: _runtimeConfig(),
);
setState(() {
  _products = result.products;
  _naturalFilterProducts = result.products;
  _activeSuggestionId = null;
  _naturalFilterConditions = result.conditions;
  _activeSuggestionConditions = null;
  _conditions = _combinedConditions();
});
```

这段代码刻意没有调用 `generateSuggestions`。原因是：卡片代表识别上下文下的导购建议，自然语言筛选只是用户追加偏好。保留原卡片、清空应用状态，能让用户继续在自然语言结果集上点击卡片。

### 3. 卡片选择哪个商品集作为操作基准

对应文件：`flutter_app/lib/main.dart`

```dart
List<Product> _suggestionActionBaseProducts() {
  return _naturalFilterConditions == null
      ? _suggestionBaseProducts
      : _naturalFilterProducts;
}
```

这段是“自然语言筛选与建议卡片并列生效”的核心：

| 当前状态 | 卡片作用对象 |
|---|---|
| 没有自然语言筛选 | 最近一次识别/属性修正结果 |
| 已有自然语言筛选 | 自然语言筛选后的结果 |

### 4. 条件如何在 UI 上合并展示

对应文件：`flutter_app/lib/main.dart`

```dart
Map<String, dynamic>? _combinedConditions([
  Map<String, dynamic>? suggestionConditions,
]) {
  final naturalConditions = _naturalFilterConditions;
  final activeConditions =
      suggestionConditions ?? _activeSuggestionConditions;
  if (naturalConditions == null && activeConditions == null) {
    return null;
  }
  if (naturalConditions == null) {
    return activeConditions;
  }
  if (activeConditions == null) {
    return naturalConditions;
  }
  return {
    'natural_language': naturalConditions,
    'suggestion_card': activeConditions,
  };
}
```

如果自然语言和卡片同时生效，UI 不会混成一个扁平对象，而是拆成：

```json
{
  "natural_language": { "price": { "max": 3000 } },
  "suggestion_card": { "store_type": ["official", "flagship"] }
}
```

这样用户能分清哪些条件来自自己输入，哪些来自卡片点击。

### 5. 重复点击卡片为什么能取消

对应文件：`flutter_app/lib/main.dart`

```dart
final suggestionId = _suggestionIdentity(suggestion);
final actionBaseProducts = _suggestionActionBaseProducts();
if (_activeSuggestionId == suggestionId) {
  setState(() {
    _products = actionBaseProducts;
    _stats = ProductStats.fromProducts(_products);
    _activeSuggestionId = null;
    _activeSuggestionConditions = null;
    _conditions = _combinedConditions();
    _hasSearched = true;
  });
  return;
}
```

这段逻辑解决的是用户体验问题：再次点击已高亮卡片时，不应重复应用同一规则，而应恢复到基准结果集。

### 6. `filter` 卡片为什么不重新请求全库

对应文件：`flutter_app/lib/main.dart`

```dart
if (suggestion.action == 'filter') {
  if (!hasLocalFilters) return;
  setState(() {
    _products = actionBaseProducts.where((product) {
      return _matchesSuggestionFilters(
        product,
        storeTypes: normalizedStoreTypes,
        ratingMin: ratingMin,
        filters: filters,
      );
    }).toList();
    _stats = ProductStats.fromProducts(_products);
    _activeSuggestionConditions = nextConditions;
    _conditions = _combinedConditions(nextConditions);
    _activeSuggestionId = suggestionId;
  });
  return;
}
```

这里直接过滤 `actionBaseProducts`，而不是调用 `/product/search`。这保证卡片描述中的“当前结果中有 N 个”与点击后的结果数量口径一致。

### 7. 后端如何用策略数组生成卡片

对应文件：`backend/src/services/suggestion.service.ts`

```typescript
interface SuggestionStrategy {
  readonly type: string;
  create(context: SuggestionContext): SuggestionCard | null;
}

const strategies: SuggestionStrategy[] = [
  {
    type: 'official_store',
    create: ({ stats }) => {
      const trustedStoreCount = stats.officialCount + stats.flagshipCount;
      if (trustedStoreCount === 0) return null;
      return {
        type: 'official_store',
        title: '只看官方/旗舰店',
        description: `当前结果中有 ${trustedStoreCount} 个官方或旗舰店商品`,
        action: 'filter',
        params: { store_types: ['official', 'flagship'] },
        priority: 4
      };
    }
  }
];
```

这就是卡片可扩展性的来源。新增卡片时新增一个策略对象即可；只要 `action` 和 `params` 能被前端识别，就不需要改 UI 结构。

### 8. 策略卡片与 LLM 卡片如何合并

对应文件：`backend/src/services/suggestion.service.ts`

```typescript
export async function generateSuggestionsWithProvider(
  products: Product[],
  provider?: AIProvider,
  limit = 5
): Promise<SuggestionCard[]> {
  const strategySuggestions = generateSuggestions(products, limit);

  if (provider?.generateSuggestions) {
    try {
      const suggestions = await provider.generateSuggestions(products);
      if (suggestions.length > 0) {
        return dedupeSuggestions([...strategySuggestions, ...suggestions])
          .sort((left, right) => right.priority - left.priority)
          .slice(0, limit);
      }
    } catch {
      return strategySuggestions;
    }
  }

  return strategySuggestions;
}
```

这段说明：LLM 可以补充建议，但规则策略永远先生成，LLM 失败时回退规则结果。这样建议卡片不会因为模型异常而消失。
