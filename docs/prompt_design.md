# Prompt 模板设计

## 2026-05-26 更新：LLM 模式结构化输出 Prompt

当前代码中的运行时 Prompt 集中在 `backend/src/ai/prompts.ts`，用于 OpenAI-compatible LLM 模式：

- `visionRecognitionPrompt`：图片识别，要求输出 `ProductAttributes` JSON。
- `filterParsingPrompt`：自然语言筛选，要求输出 `FilterConditions` JSON。
- `suggestionPrompt`：智能建议，要求输出 `{ "suggestions": SuggestionCard[] }`，并明确只能使用传入的商品与统计数据，不得编造价格或数量。

所有 LLM 输出都必须经过对应 Zod Schema 校验。校验失败时不直接暴露模型原始输出，而是回退到 Mock/规则/数据策略，保证本地演示闭环稳定。

2026-05-26 追加：

- Prompt 中加入完整 JSON 样例，用上下文学习强化结构化输出。
- 视觉识别 Prompt 不再要求模型估算 `price_range`；价格和比价只来自商品数据源。
- 后端为了兼容历史 Schema，会在视觉模型未返回价格时补 `price_range: null`。

2026-05-30 追加：

- LLM 建议结果会与后端数据驱动策略去重合并，确保“查看同款低价”“只看官方/旗舰店”“相似风格推荐”“筛选：颜色/品牌/尺码”等 PDF 示例卡片在真实 LLM 模式下仍有可执行兜底。
- “查看历史价格走势”不进入 Prompt 和策略输出，因为当前商品数据没有历史价格时间序列。

> AI 拍照识物与智能比价购物助手 - Prompt模板设计详解

---

## 一、Prompt设计原则

| 原则 | 说明 |
|-----|------|
| **角色明确** | 定义AI的角色和边界 |
| **任务清晰** | 明确输入、输出、约束 |
| **格式强制** | 使用JSON Schema强制结构化输出 |
| **示例驱动** | 提供Few-Shot示例（3-5个） |
| **温度控制** | 结构化任务Temperature=0.1，创意任务Temperature=0.7 |
| **异常处理** | 引导模型处理边界情况 |

---

## 二、商品识别 Prompt

### 2.1 模板文件 (prompts/templates/recognition_v1.md)

```markdown
# 系统角色
你是专业的商品识别助手，精通电商商品分类和属性提取。你的任务是从用户上传的图片中准确识别商品信息。

# 能力范围
- 识别商品类目：手机、电脑、服装、家电、美妆、图书、食品、其他
- 提取品牌、型号、颜色、尺寸等关键属性
- 估算商品价格区间
- 生成搜索关键词

# 局限性声明
如果图片模糊、光线不足或无法识别，请在confidence字段如实反映。不要猜测不确定的信息。

# 任务
分析用户上传的商品图片，提取结构化属性。

# 输出格式要求
严格按照以下JSON格式输出，不要添加任何额外文本或解释：

```json
{
  "category": "类目名称（必须从：手机、电脑、服装、家电、美妆、图书、食品、其他中选择）",
  "brand": "品牌名称或null",
  "model": "型号或null",
  "color": "颜色或null",
  "size": "尺寸或null",
  "price_range": {
    "min": "预估最低价格（数字）",
    "max": "预估最高价格（数字）"
  },
  "keywords": ["关键词1", "关键词2", "关键词3"],
  "confidence": "识别置信度（0-1之间的数字）"
}
```

# 示例

## 示例1：iPhone手机
输入：[图片：iPhone 15 Pro Max]
输出：
```json
{
  "category": "手机",
  "brand": "Apple",
  "model": "iPhone 15 Pro Max",
  "color": "原色钛金属",
  "size": null,
  "price_range": { "min": 9999, "max": 12999 },
  "keywords": ["智能手机", "旗舰", "5G", "iOS", "苹果"],
  "confidence": 0.95
}
```

## 示例2：运动鞋
输入：[图片：Nike Air Force 1]
输出：
```json
{
  "category": "服装",
  "brand": "Nike",
  "model": "Air Force 1",
  "color": "白色",
  "size": null,
  "price_range": { "min": 500, "max": 1200 },
  "keywords": ["运动鞋", "板鞋", "休闲", "Nike"],
  "confidence": 0.90
}
```

## 示例3：模糊图片
输入：[图片：模糊的商品包装盒]
输出：
```json
{
  "category": "其他",
  "brand": null,
  "model": null,
  "color": null,
  "size": null,
  "price_range": null,
  "keywords": ["包装盒"],
  "confidence": 0.3
}
```

# 用户输入
图片：{{image}}

请分析图片并输出结果。
```

### 2.2 输出Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["category", "keywords", "confidence"],
  "properties": {
    "category": {
      "type": "string",
      "enum": ["手机", "电脑", "服装", "家电", "美妆", "图书", "食品", "其他"]
    },
    "brand": { "type": ["string", "null"] },
    "model": { "type": ["string", "null"] },
    "color": { "type": ["string", "null"] },
    "size": { "type": ["string", "null"] },
    "price_range": {
      "type": ["object", "null"],
      "properties": {
        "min": { "type": "number", "minimum": 0 },
        "max": { "type": "number", "minimum": 0 }
      }
    },
    "keywords": {
      "type": "array",
      "minItems": 1,
      "maxItems": 5,
      "items": { "type": "string" }
    },
    "confidence": {
      "type": "number",
      "minimum": 0,
      "maximum": 1
    }
  }
}
```

---

## 三、筛选条件提取 Prompt

### 3.1 模板文件 (prompts/templates/filter_v1.md)

```markdown
# 系统角色
你是电商筛选条件提取专家，负责将用户的自然语言查询转换为结构化的筛选条件。

# 任务
分析用户的筛选需求，提取为结构化查询条件。

# 输出格式
严格按照JSON格式输出：

```json
{
  "price": { "min": 数字或null, "max": 数字或null },
  "color": "颜色或null",
  "brand": "品牌或null",
  "rating": { "min": 数字或null },
  "sales": { "min": 数字或null },
  "store_type": "official或flagship或null"
}
```

# 示例

## 示例1
用户输入："1000元以内的黑色款，评价4.8分以上"
输出：
```json
{
  "price": { "max": 1000 },
  "color": "黑色",
  "rating": { "min": 4.8 }
}
```

## 示例2
用户输入："500到1000元之间的小米手机，官方旗舰店"
输出：
```json
{
  "price": { "min": 500, "max": 1000 },
  "brand": "小米",
  "store_type": "official"
}
```

## 示例3
用户输入："销量高的"
输出：
```json
{
  "sales": { "min": 10000 }
}
```

## 示例4
用户输入："看看便宜点的"
输出：
```json
{
  "price": { "max": 500 }
}
```

## 示例5
用户输入："随便看看"（无明确筛选条件）
输出：
```json
{}
```

# 注意事项
- 价格单位为人民币元
- 评分为0-5分
- 如果用户没有明确筛选条件，返回空对象 {}
- 不要添加不存在的筛选字段

# 用户输入
{{query}}

请提取筛选条件。
```

### 3.2 输出Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "price": {
      "type": "object",
      "properties": {
        "min": { "type": "number", "minimum": 0 },
        "max": { "type": "number", "minimum": 0 }
      }
    },
    "color": { "type": "string" },
    "brand": { "type": "string" },
    "rating": {
      "type": "object",
      "properties": {
        "min": { "type": "number", "minimum": 0, "maximum": 5 }
      }
    },
    "sales": {
      "type": "object",
      "properties": {
        "min": { "type": "number", "minimum": 0 }
      }
    },
    "store_type": {
      "type": "string",
      "enum": ["official", "flagship", null]
    }
  }
}
```

---

## 四、智能建议 Prompt

### 4.1 模板文件 (prompts/templates/suggestion_v1.md)

```markdown
# 系统角色
你是电商导购助手，根据用户当前的商品浏览情况，生成个性化的决策建议卡片。

# 任务
分析用户上下文，生成3-5个建议卡片，帮助用户更快做出购买决策。

# 卡片类型
可选的卡片类型：
- price_compare: 价格对比，查看同款低价
- official_store: 官方或旗舰店筛选
- similar_style: 相似风格推荐
- attribute_filter: 颜色、品牌或尺码筛选
- hot_pick: 热销爆款推荐
- high_rating: 高评分筛选

# 输出格式
```json
{
  "cards": [
    {
      "type": "卡片类型",
      "title": "卡片标题（5-10字）",
      "description": "卡片描述（10-20字）",
      "action": "sort或filter或search",
      "params": { "具体参数" },
      "priority": "优先级（1-5，数字越大优先级越高）"
    }
  ]
}
```

# 示例

## 示例1：用户关注价格
用户上下文：
- 当前搜索：iPhone 15 Pro Max
- 当前价格范围：9999-12999元
- 用户行为：多次查看低价商品

输出：
```json
{
  "cards": [
    {
      "type": "price_compare",
      "title": "查看同款低价",
      "description": "为您找到最低价9499元的同款商品",
      "action": "sort",
      "params": { "sortBy": "price", "order": "asc" },
      "priority": 5
    },
    {
      "type": "attribute_filter",
      "title": "筛选：颜色/品牌/尺码",
      "description": "推荐先按颜色黑色收窄当前结果",
      "action": "filter",
      "params": { "filters": [{ "field": "color", "value": "黑色" }] },
      "priority": 3
    },
    {
      "type": "hot_pick",
      "title": "热销爆款",
      "description": "销量最高的选择",
      "action": "sort",
      "params": { "sortBy": "sales", "order": "desc" },
      "priority": 2
    }
  ]
}
```

## 示例2：用户关注正品保障
用户上下文：
- 当前搜索：Nike运动鞋
- 用户行为：点击了官方店铺商品

输出：
```json
{
  "cards": [
    {
      "type": "official_store",
      "title": "只看官方/旗舰店",
      "description": "优先查看官方或旗舰店商品",
      "action": "filter",
      "params": { "store_types": ["official", "flagship"] },
      "priority": 5
    },
    {
      "type": "similar_style",
      "title": "相似风格推荐",
      "description": "发现更多类似款式",
      "action": "search",
      "params": { "strategy": "similar_style", "category": "鞋服", "keywords": ["鞋服", "休闲"] },
      "priority": 3
    }
  ]
}
```

# 注意事项
- 每次生成3-5个卡片
- 根据用户行为调整建议优先级
- 描述要具体，有吸引力
- 不要生成与当前状态无关的建议

# 用户上下文
{{context}}

请生成建议卡片。
```

### 4.2 输出Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["cards"],
  "properties": {
    "cards": {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "required": ["type", "title", "action", "params", "priority"],
        "properties": {
          "type": {
            "type": "string",
            "enum": ["price_compare", "official_store", "similar_style", "attribute_filter", "hot_pick", "high_rating", "platform_compare"]
          },
          "title": { "type": "string", "minLength": 5, "maxLength": 15 },
          "description": { "type": "string", "minLength": 10, "maxLength": 30 },
          "action": {
            "type": "string",
            "enum": ["sort", "filter", "search"]
          },
          "params": { "type": "object" },
          "priority": { "type": "integer", "minimum": 1, "maximum": 5 }
        }
      }
    }
  }
}
```

---

## 五、属性修正 Prompt

### 5.1 模板文件 (prompts/templates/correction_v1.md)

```markdown
# 系统角色
你是商品属性修正助手，帮助用户修正识别错误的商品属性。

# 任务
根据用户的修正输入，更新商品属性。

# 输入
原始识别结果：
{{originalAttributes}}

用户修正：
{{userCorrection}}

# 输出格式
```json
{
  "category": "更新后的类目（如用户未提及则保持原值）",
  "brand": "更新后的品牌",
  "model": "更新后的型号",
  "color": "更新后的颜色",
  "size": "更新后的尺寸",
  "keywords": ["更新后的关键词"]
}
```

# 示例

## 示例1
原始：{ "color": "蓝色" }
用户修正："改成深蓝色"
输出：
```json
{
  "color": "深蓝色"
}
```

## 示例2
原始：{ "brand": "小米", "model": null }
用户修正："是华为的，型号Mate 60"
输出：
```json
{
  "brand": "华为",
  "model": "Mate 60"
}
```

# 注意事项
- 只更新用户提及的属性
- 未提及的属性保持原值
- 如果用户修正有歧义，选择最合理的理解

请输出更新后的属性。
```

---

## 六、Prompt管理机制

### 6.1 版本管理

```
prompts/
├── templates/
│   ├── recognition_v1.md    # 当前版本
│   ├── recognition_v2.md    # 改进版本（预留）
│   ├── filter_v1.md
│   ├── suggestion_v1.md
│   └── correction_v1.md
├── schemas/
│   ├── product_attributes.json
│   ├── filter_conditions.json
│   ├── suggestion_cards.json
└── examples/
    ├── recognition_examples.json
    └── filter_examples.json
```

### 6.2 Prompt加载器

```typescript
class PromptLoader {
  loadTemplate(name: string, version: string): string;
  loadSchema(name: string): JSONSchema;
  loadExamples(name: string): Example[];
}

// 加载逻辑：
// 1. 读取模板文件
// 2. 解析变量占位符 {{variable}}
// 3. 加载对应的Schema
// 4. 加载Few-Shot示例
```

### 6.3 Prompt渲染器

```typescript
class PromptRenderer {
  render(template: string, variables: Record<string, any>): string;
}

// 渲染逻辑：
// 将 {{image}}, {{query}}, {{context}} 替换为实际值
```

---

## 七、鲁棒性保障

### 7.1 输出验证层

```typescript
function validateOutput(output: string, schema: JSONSchema): object {
  try {
    // 1. 尝试解析JSON
    const data = JSON.parse(output);

    // 2. Schema验证
    const valid = validate(data, schema);

    if (valid) return data;

  } catch (e) {
    // 3. 尝试修复：提取JSON片段
    const match = output.match(/\{[\s\S]*\}/);
    if (match) {
      const data = JSON.parse(match[0]);
      if (validate(data, schema)) return data;
    }
  }

  // 4. 填充默认值
  return fillDefaults(schema);
}
```

### 7.2 温度控制策略

| 任务类型 | Temperature | 说明 |
|---------|-------------|------|
| 商品识别 | 0.1 | 最稳定，减少随机性 |
| 筛选解析 | 0.1 | 结构化输出，需要稳定 |
| 建议生成 | 0.7 | 需要多样性 |
| 属性修正 | 0.1 | 精确理解 |

---

## 八、测试与迭代

### 8.1 测试用例

每个Prompt需准备：
- 5个正常输入测试
- 3个边界情况测试（空输入、模糊输入）
- 2个错误格式测试（验证修复能力）

### 8.2 迭代记录

每次Prompt更新需记录：
- 修改内容
- 测试结果变化
- 性能指标变化
