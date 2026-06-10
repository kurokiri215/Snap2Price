# API 说明文档

后端默认地址：

```text
http://localhost:3000/api/v1
```

完整 OpenAPI 规范见同目录：

```text
deliverables/review_package/openapi.yaml
```

源文件位于：

```text
docs/openapi.yaml
```

## 1. 通用响应格式

成功：

```json
{
  "success": true,
  "data": {}
}
```

失败：

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "用户可读错误信息"
  }
}
```

## 2. 核心端点

| 端点 | 方法 | 功能 |
| --- | --- | --- |
| `/health` | GET | 健康检查，返回 AI Provider、数据源、限流和并发保护配置 |
| `/config/options` | GET | 返回本地演示可选数据源和 AI 模式 |
| `/product/recognize` | POST | 图片识别，返回识别属性、商品结果、比价统计、AI 状态和检索信息 |
| `/product/search` | POST | 按关键词、类目、品牌、价格、评分等条件检索商品 |
| `/product/sort` | POST | 对商品列表按价格、销量、评分、综合分排序 |
| `/product/correct` | POST | 修正识别属性后重新检索商品 |
| `/filter/parse` | POST | 解析自然语言筛选条件并返回筛选后的商品 |
| `/suggestion/generate` | POST | 根据当前商品结果生成智能建议卡片 |

## 3. 商品识别接口

```http
POST /api/v1/product/recognize
Content-Type: application/json
```

请求示例：

```json
{
  "image": "data:image/jpeg;base64,...",
  "runtime": {
    "dataSource": "mock",
    "vision": {
      "mode": "mock",
      "apiFormat": "volcengine-ark"
    },
    "text": {
      "mode": "mock",
      "apiFormat": "volcengine-ark"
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
    "products": [
      {
        "id": "uuid",
        "platform": "taobao",
        "title": "Apple iPhone 15 示例商品",
        "category": "手机",
        "brand": "Apple",
        "model": "iPhone 15",
        "price": 5999,
        "image_url": "https://example.com/mock/product.jpg",
        "product_url": "https://demo.snap2price.example/taobao/products/uuid",
        "sales": 1000,
        "rating": 4.8,
        "review_count": 200,
        "store": {
          "name": "Apple旗舰店",
          "type": "flagship",
          "rating": 4.9
        },
        "tags": [],
        "attributes": {}
      }
    ],
    "stats": {
      "totalCount": 50,
      "lowestPrice": 3999,
      "averagePrice": 5200,
      "platformStats": {}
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

## 4. 自然语言筛选接口

```http
POST /api/v1/filter/parse
Content-Type: application/json
```

请求示例：

```json
{
  "query": "3000 元以内，评分 4.5 以上，只看官方店",
  "base": {
    "category": "手机",
    "keywords": ["智能手机"]
  },
  "runtime": {
    "dataSource": "mock",
    "text": {
      "mode": "mock",
      "apiFormat": "volcengine-ark"
    }
  }
}
```

响应示例：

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

## 5. 搜索接口

```http
POST /api/v1/product/search
Content-Type: application/json
```

PostgreSQL 数据源请求示例：

```json
{
  "runtime": { "dataSource": "postgres" },
  "keywords": ["智能手机", "苹果"],
  "limit": 5
}
```

## 6. 错误码

| 错误码 | 含义 |
| --- | --- |
| `INVALID_IMAGE` | 图片格式或内容不合法 |
| `RECOGNITION_FAILED` | 识别失败 |
| `PARSER_FAILED` | 自然语言筛选解析失败 |
| `SESSION_NOT_FOUND` | 会话不存在 |
| `RATE_LIMIT_EXCEEDED` | 请求频率超过限制 |
| `SERVICE_BUSY` | 并发请求超过系统保护阈值 |
| `INTERNAL_ERROR` | 内部服务错误 |

## 7. 验收命令示例

健康检查：

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

PostgreSQL 搜索：

```powershell
$body = @{
  runtime = @{ dataSource = "postgres" }
  keywords = @("智能手机", "苹果")
  limit = 5
} | ConvertTo-Json -Depth 5

Invoke-RestMethod http://localhost:3000/api/v1/product/search `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```
