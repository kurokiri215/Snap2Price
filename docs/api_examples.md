# API 示例

> 用于评审快速理解后端接口。完整接口设计见 `api_design.md`。

默认本地地址：

```text
http://localhost:3000/api/v1
```

---

## 健康检查

```http
GET /api/v1/health
```

示例响应：

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "ai-byte-class-backend",
    "environment": "production",
    "aiProvider": "mock",
    "activeAIProvider": "mock",
    "runtimeConfig": {
      "dataSources": ["mock"],
      "aiModes": ["mock", "llm"],
      "visionAndTextConfiguredSeparately": true
    }
  }
}
```

---

## 商品识别

```http
POST /api/v1/product/recognize
Content-Type: application/json
```

示例请求：

```json
{
  "image": "data:image/jpeg;base64,...",
  "runtime": {
    "dataSource": "mock",
    "vision": {
      "mode": "mock",
      "apiFormat": "volcengine-ark",
      "baseUrl": "",
      "model": "",
      "apiKey": ""
    },
    "text": {
      "mode": "mock",
      "apiFormat": "volcengine-ark",
      "baseUrl": "",
      "model": "",
      "apiKey": ""
    }
  }
}
```

关键响应字段：

```json
{
  "success": true,
  "data": {
    "sessionId": "uuid",
    "attributes": {
      "category": "手机",
      "brand": "Apple",
      "model": "iPhone",
      "color": "黑色",
      "size": null,
      "price_range": null,
      "keywords": ["智能手机", "iPhone"],
      "confidence": 0.86
    },
    "products": [],
    "stats": {
      "totalCount": 50,
      "lowestPrice": 3999,
      "averagePrice": 5200,
      "platformStats": {
        "taobao": { "count": 18, "lowestPrice": 3999, "averagePrice": 5100 }
      }
    },
    "ai": {
      "requestedMode": "mock",
      "activeProvider": "mock",
      "usedFallback": false,
      "fallbackReason": null
    },
    "search": {
      "strategy": "full-query",
      "relaxed": false,
      "relaxedFields": []
    }
  }
}
```

评审解释：

- `ai` 用于判断当前是否真实调用 LLM 或发生回退。
- `search` 用于解释检索策略和是否放宽条件。
- `stats` 中的比价统计来自返回商品集合计算。

---

## 自然语言筛选

```http
POST /api/v1/filter/parse
Content-Type: application/json
```

示例请求：

```json
{
  "query": "3000 元以内，评分 4.5 以上，只看官方店",
  "base": {
    "category": "手机",
    "keywords": ["智能手机"]
  },
  "runtime": {
    "dataSource": "mock",
    "vision": { "mode": "mock", "apiFormat": "volcengine-ark" },
    "text": { "mode": "mock", "apiFormat": "volcengine-ark" }
  }
}
```

关键响应字段：

```json
{
  "success": true,
  "data": {
    "conditions": {
      "price": { "max": 3000 },
      "rating": { "min": 4.5 },
      "store_type": "official"
    },
    "products": [],
    "stats": {},
    "search": {
      "strategy": "category-keywords",
      "relaxed": true,
      "relaxedFields": ["brand", "model"]
    }
  }
}
```

---

## 建议生成

```http
POST /api/v1/suggestion/generate
Content-Type: application/json
```

示例请求：

```json
{
  "products": [],
  "limit": 5,
  "runtime": {
    "dataSource": "mock",
    "vision": { "mode": "mock", "apiFormat": "volcengine-ark" },
    "text": { "mode": "mock", "apiFormat": "volcengine-ark" }
  }
}
```

示例建议：

```json
{
  "suggestions": [
    {
      "type": "price_compare",
      "title": "查看同款低价",
      "description": "为您找到最低价 2999 元的同类商品",
      "action": "sort",
      "params": {
        "sortBy": "price",
        "order": "asc"
      },
      "priority": 5
    },
    {
      "type": "official_store",
      "title": "只看官方/旗舰店",
      "description": "当前结果中有 12 个官方或旗舰店商品",
      "action": "filter",
      "params": {
        "store_types": ["official", "flagship"]
      },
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
    }
  ]
}
```

---

## 属性修正

```http
POST /api/v1/product/correct
Content-Type: application/json
```

示例请求：

```json
{
  "attributes": {
    "category": "数码",
    "brand": null,
    "model": null,
    "color": null,
    "size": null,
    "price_range": null,
    "keywords": ["laptop"],
    "confidence": 0.7
  },
  "attribute": "category",
  "value": "电脑",
  "runtime": {
    "dataSource": "mock",
    "vision": { "mode": "mock", "apiFormat": "volcengine-ark" },
    "text": { "mode": "mock", "apiFormat": "volcengine-ark" }
  }
}
```

响应会返回修正后的 `attributes`、重新召回的 `products`、`stats` 和 `search` 信息。
