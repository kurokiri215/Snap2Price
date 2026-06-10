# API 设计

> AI 拍照识物与智能比价购物助手 - API端点设计

---

## 当前实现状态（2026-05-23）

已实现后端基础健康检查接口：

### GET /api/v1/health

**功能**：检查后端服务是否启动，并返回当前环境和 AI Provider。

**响应**：

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "ai-byte-class-backend",
    "environment": "development",
    "aiProvider": "mock",
    "activeAIProvider": "mock",
    "aiProviderFallbackReason": null,
    "timestamp": "2026-05-23T09:30:00.000Z"
  }
}
```

---

## 2026-06-09 更新：商品购买链接字段

`Product` 响应新增 `product_url` 字段，用于识物后提供可展示、可复制的商品购买入口：

```json
{
  "id": "00000000-0000-4000-8000-000000000001",
  "platform": "taobao",
  "title": "示例商品",
  "image_url": "https://example.com/mock/product.jpg",
  "product_url": "https://demo.snap2price.example/taobao/products/00000000-0000-4000-8000-000000000001"
}
```

当前 `product_url` 为稳定生成的模拟 URL，仅用于本地演示“识别 -> 检索 -> 提供购物链接”的业务闭环；原始公开数据中的来源链接如 `attributes.source_link` 保留为数据溯源字段，不作为前端默认购物入口。

---

## 2026-05-26 更新：本地运行时配置

当前本地演示支持在请求体中携带 `runtime`，用于选择商品数据源以及视觉/文本 AI 模式。商品数据源目前只有 `mock` 可选；视觉处理和文本能力（智能建议、自然语言筛选）分开配置。

```json
{
  "runtime": {
    "dataSource": "mock",
    "vision": {
      "mode": "mock",
      "apiFormat": "volcengine-ark",
      "baseUrl": "http://localhost:11434/v1",
      "model": "llava",
      "apiKey": ""
    },
    "text": {
      "mode": "llm",
      "apiFormat": "volcengine-ark",
      "baseUrl": "http://localhost:11434/v1",
      "model": "qwen2.5",
      "apiKey": ""
    }
  }
}
```

适用端点：

- `POST /api/v1/product/recognize`：使用 `runtime.vision` 做视觉识别，失败时回退 Mock 识别。
- `POST /api/v1/filter/parse`：使用 `runtime.text` 做自然语言筛选解析，失败时回退规则解析。
- `POST /api/v1/suggestion/generate`：使用 `runtime.text` 生成建议卡片，失败时回退基于商品统计的策略建议。
- `POST /api/v1/product/search|sort|correct`：保留 `runtime` 字段以维持前后端统一配置协议。

`runtime.vision.apiFormat` 和 `runtime.text.apiFormat` 当前支持：

- `openai-compatible`：OpenAI 兼容 `/chat/completions`。
- `volcengine-ark`：火山方舟/豆包 `/api/v3/chat/completions`。
- `ollama`：Ollama 原生 `/api/chat`。

`/product/recognize` 响应会包含 `ai` 字段，便于确认是否真正调用视觉 LLM：

```json
{
  "ai": {
    "requestedMode": "llm",
    "activeProvider": "llm",
    "usedFallback": false,
    "fallbackReason": null
  }
}
```

商品识别、商品搜索、属性修正和自然语言筛选响应会包含 `search` 字段，用于解释检索策略：

```json
{
  "search": {
    "strategy": "category-keywords",
    "relaxed": true,
    "relaxedFields": ["brand", "model", "color"]
  }
}
```

- `strategy`：实际使用的检索策略，`full-query` 表示未放宽。
- `relaxed`：是否因为结果过少而放宽部分条件。
- `relaxedFields`：被放宽的属性或关键词字段。

新增配置发现接口：

### GET /api/v1/config/options

返回本地演示可选配置。

```json
{
  "success": true,
  "data": {
    "dataSources": [
      { "id": "mock", "label": "Mock" },
      { "id": "postgres", "label": "PostgreSQL" }
    ],
    "aiModes": [
      { "id": "mock", "label": "Mock response" },
      { "id": "llm", "label": "OpenAI-compatible LLM" }
    ],
    "capabilities": {
      "vision": ["mock", "llm"],
      "text": ["mock", "llm"]
    }
  }
}
```

已实现以下 Mock API：

- `POST /api/v1/product/recognize`
- `POST /api/v1/product/search`
- `POST /api/v1/product/sort`
- `POST /api/v1/filter/parse`
- `POST /api/v1/suggestion/generate`

以上接口默认基于 `data/mock_products.json` 工作。若配置 `DATABASE_URL` 并导入数据，也可通过 `DATA_SOURCE=postgres` 或请求体 `runtime.dataSource=postgres` 切换到 PostgreSQL 商品数据源。

---

## 一、API总览

| 端点 | 方法 | 功能 | 优先级 |
|-----|------|------|--------|
| `/api/v1/product/recognize` | POST | 商品识别 | P0 |
| `/api/v1/product/correct` | POST | 属性修正 | P1 |
| `/api/v1/filter/parse` | POST | 筛选解析 | P0 |
| `/api/v1/product/search` | POST | 商品搜索 | P1 |
| `/api/v1/suggestion/generate` | POST | 建议生成 | P0 |
| `/api/v1/product/sort` | POST | 商品排序 | P1 |
| `/api/v1/session/create` | POST | 创建会话 | P0 |
| `/api/v1/session/{id}` | GET | 获取会话 | P1 |

---

## 二、商品识别 API

### POST /api/v1/product/recognize

**功能**：上传图片，VLM识别商品属性，返回商品列表

**请求**：
```json
{
  "image": "base64_encoded_image",
  "sessionId": "可选，用于关联会话"
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "sessionId": "uuid",
    "attributes": {
      "category": "手机",
      "brand": "Apple",
      "model": "iPhone 15 Pro Max",
      "color": "原色钛金属",
      "price_range": { "min": 9999, "max": 12999 },
      "keywords": ["智能手机", "旗舰", "5G"],
      "confidence": 0.95
    },
    "products": [
      {
        "id": "uuid",
        "platform": "taobao",
        "title": "Apple iPhone 15 Pro Max 原色钛金属",
        "price": 9999,
        "sales": 5000,
        "rating": 4.9,
        "store": { "type": "official" }
      }
    ],
    "stats": {
      "totalCount": 50,
      "platformCount": { "taobao": 20, "jd": 15, "pdd": 15 },
      "platformStats": {
        "taobao": { "count": 20, "lowestPrice": 5000, "averagePrice": 6200 },
        "jd": { "count": 15, "lowestPrice": 5200, "averagePrice": 6500 },
        "pdd": { "count": 15, "lowestPrice": 4800, "averagePrice": 5900 }
      },
      "lowestPrice": 4800,
      "averagePrice": 6200
    },
    "search": {
      "strategy": "full-query",
      "relaxed": false,
      "relaxedFields": []
    }
  }
}
```

**错误响应**：
```json
{
  "success": false,
  "error": {
    "code": "RECOGNITION_FAILED",
    "message": "无法识别商品，请上传更清晰的图片"
  }
}
```

---

## 三、属性修正 API

### POST /api/v1/product/correct

**功能**：用户修正识别错误的属性，重新检索商品

**请求**：
```json
{
  "sessionId": "uuid",
  "attributes": {
    "category": "手机",
    "brand": "Apple",
    "model": null,
    "color": null,
    "size": null,
    "price_range": { "min": 1000, "max": 15000 },
    "keywords": ["手机"],
    "confidence": 0.7
  },
  "attribute": "color",
  "value": "黑色",
  "limit": 50
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "attributes": {
      "category": "手机",
      "brand": "Apple",
      "model": null,
      "color": "黑色",
      "size": null,
      "price_range": { "min": 1000, "max": 15000 },
      "keywords": ["手机", "Apple", "黑色"],
      "confidence": 0.7
    },
    "products": [ /* 更新后的商品列表 */ ],
    "stats": { /* 更新后的比价统计 */ }
  }
}
```

---

## 四、筛选解析 API

### POST /api/v1/filter/parse

**功能**：LLM解析自然语言筛选条件

**请求**：
```json
{
  "sessionId": "uuid",
  "query": "1000元以内，黑色，官方店，评价4.8分以上",
  "base": {
    "category": "手机",
    "brand": "Apple",
    "limit": 50
  }
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "conditions": {
      "price": { "max": 1000 },
      "color": "黑色",
      "rating": { "min": 4.8 },
      "store_type": "official"
    },
    "products": [ /* 筛选后的商品列表 */ ],
    "message": "为您筛选出15个商品",
    "totalCount": 15
  }
}
```

---

## 五、商品搜索 API

### POST /api/v1/product/search

**功能**：根据关键词或属性搜索商品

**请求**：
```json
{
  "keywords": ["iPhone", "Apple"],
  "category": "手机",
  "brand": "Apple",
  "priceMin": 5000,
  "priceMax": 15000,
  "limit": 50
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "products": [ /* 商品列表 */ ],
    "stats": {
      "totalCount": 100,
      "platformStats": {
        "taobao": { "count": 40, "lowestPrice": 5000 },
        "jd": { "count": 30, "lowestPrice": 5200 },
        "pdd": { "count": 30, "lowestPrice": 4800 }
      }
    },
    "search": {
      "strategy": "full-query",
      "relaxed": false,
      "relaxedFields": []
    }
  }
}
```

---

## 六、建议生成 API

### POST /api/v1/suggestion/generate

**功能**：根据用户上下文生成智能建议卡片

**请求**：
```json
{
  "sessionId": "uuid"
}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "type": "price_compare",
        "title": "查看同款低价",
        "description": "为您找到最低价9499元的同款商品",
        "action": "sort",
        "params": { "sortBy": "price", "order": "asc" },
        "priority": 5
      },
      {
        "type": "official_store",
        "title": "只看官方/旗舰店",
        "description": "当前结果中有 12 个官方或旗舰店商品",
        "action": "filter",
        "params": { "store_types": ["official", "flagship"] },
        "priority": 4
      },
      {
        "type": "similar_style",
        "title": "相似风格推荐",
        "description": "查看更多 黑色手机 相关商品",
        "action": "search",
        "params": {
          "strategy": "similar_style",
          "category": "手机",
          "keywords": ["手机", "黑色"],
          "limit": 50
        },
        "priority": 3
      },
      {
        "type": "attribute_filter",
        "title": "筛选：颜色/品牌/尺码",
        "description": "推荐先按颜色黑色收窄当前结果",
        "action": "filter",
        "params": {
          "filters": [{ "field": "color", "value": "黑色" }]
        },
        "priority": 4
      }
    ]
  }
}
```

---

## 七、商品排序 API

### POST /api/v1/product/sort

**功能**：对商品列表进行排序

**当前实现**：已实现 Mock 版本。可传入 `products` 直接排序，也可传入 `category`、`brand`、`color` 后从 Mock 数据源检索再排序。

**请求**：
```json
{
  "sessionId": "uuid",
  "sortBy": "price",
  "order": "asc"
}
```

**sortBy选项**：
| 值 | 说明 |
|---|------|
| `comprehensive` | 综合排序（默认） |
| `price` | 价格排序 |
| `sales` | 销量排序 |
| `rating` | 评分排序 |

**响应**：
```json
{
  "success": true,
  "data": {
    "products": [ /* 排序后的商品列表 */ ]
  }
}
```

---

## 八、会话管理 API

### POST /api/v1/session/create

**功能**：创建新会话

**请求**：
```json
{}
```

**响应**：
```json
{
  "success": true,
  "data": {
    "sessionId": "uuid",
    "createdAt": "2024-05-20T10:00:00Z"
  }
}
```

### GET /api/v1/session/{id}

**功能**：获取会话详情

**响应**：
```json
{
  "success": true,
  "data": {
    "sessionId": "uuid",
    "attributes": { /* 当前属性 */ },
    "products": [ /* 当前商品列表 */ ],
    "appliedFilters": { /* 已应用的筛选 */ },
    "history": [ /* 对话历史 */ ]
  }
}
```

---

## 九、API错误码

| 错误码 | 说明 |
|-------|------|
| `RECOGNITION_FAILED` | 商品识别失败 |
| `INVALID_IMAGE` | 图片格式无效 |
| `PARSER_FAILED` | 筛选解析失败 |
| `SESSION_NOT_FOUND` | 会话不存在 |
| `RATE_LIMIT_EXCEEDED` | 请求频率超限 |
| `SERVICE_BUSY` | 服务当前并发请求过高，请稍后重试 |
| `INTERNAL_ERROR` | 内部服务错误 |

---

## 十、请求限流

| 端点类型 | 限制 |
|---------|------|
| 识别API | 10次/分钟 |
| 其他API | 30次/分钟 |

当前后端已在 Express 层实现轻量请求保护：

- `POST /api/v1/product/recognize` 默认每 IP 每分钟 10 次。
- 其他业务 API 默认每 IP 每路径每分钟 30 次。
- `/health` 和 `/config/options` 不参与限流，便于本地健康检查和配置发现。
- 超过速率限制返回 HTTP 429，错误码 `RATE_LIMIT_EXCEEDED`。
- 超过最大并发请求数返回 HTTP 503，错误码 `SERVICE_BUSY`。
- 响应头包含 `X-RateLimit-Limit`、`X-RateLimit-Remaining`、`X-RateLimit-Reset`，超限时包含 `Retry-After`。

可通过环境变量调整：

```text
REQUEST_GUARD_STORE=memory
REQUEST_GUARD_REDIS_PREFIX=ai-byte-class
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_RECOGNITION_PER_WINDOW=10
RATE_LIMIT_DEFAULT_PER_WINDOW=30
MAX_CONCURRENT_REQUESTS=64
CONCURRENCY_LOCK_TTL_MS=30000
```

`REQUEST_GUARD_STORE` 支持：

| 值 | 说明 |
|----|------|
| `memory` | 单进程内存计数，适合本地 Demo 与测试 |
| `redis` | 通过 `REDIS_URL` 使用 Redis 共享速率限制和并发计数，适合多实例部署 |

`GET /api/v1/health` 会返回 `requestProtection` 字段，便于确认当前限流存储、窗口、阈值和并发上限。

---

## 十一、API响应格式规范

### 成功响应

```json
{
  "success": true,
  "data": { /* 业务数据 */ }
}
```

### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "用户友好错误信息"
  }
}
```
