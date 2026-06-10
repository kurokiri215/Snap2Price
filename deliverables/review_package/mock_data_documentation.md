# 商品模拟数据说明文档

本项目使用模拟商品数据支撑本地演示和评审验收。模拟数据用于展示“识别 -> 检索 -> 比价 -> 建议 -> 购物链接”的业务闭环，不代表真实库存、实时价格或真实交易链接。

## 1. 数据文件

| 文件 | 说明 |
| --- | --- |
| `data/mock_products.json` | 当前应用默认读取的演示商品数据 |
| `scripts/generate_mock_data.mjs` | 基础 Mock 商品生成脚本 |
| `scripts/import_kaggle_ecommerce.mjs` | 公开样例电商数据转换脚本 |
| `scripts/import_amazon_electronics.mjs` | Amazon Electronics 样例数据转换脚本 |
| `backend/scripts/import_mock_products_to_postgres.mjs` | 将 Mock 商品导入 PostgreSQL 的脚本 |

## 2. 当前数据规模

当前 `data/mock_products.json` 共 3620 条商品。

平台分布：

| 平台 | 数量 |
| --- | ---: |
| taobao | 1237 |
| jd | 1187 |
| pdd | 1196 |

类目分布：

| 类目 | 数量 |
| --- | ---: |
| 数码 | 1192 |
| 鞋服 | 827 |
| 手机配件 | 340 |
| 手机 | 279 |
| 数码配件 | 259 |
| 家电 | 206 |
| 电脑配件 | 165 |
| 电脑 | 157 |
| 其他 | 58 |
| 饰品 | 38 |
| 箱包 | 34 |
| 美妆 | 27 |
| 家居 | 27 |
| 服饰配件 | 11 |

## 3. Product 字段

```typescript
interface Product {
  id: string;
  platform: 'taobao' | 'jd' | 'pdd';
  title: string;
  category: string;
  brand: string | null;
  model: string | null;
  price: number;
  original_price: number | null;
  color: string | null;
  size: string | null;
  image_url: string;
  product_url: string;
  sales: number;
  rating: number;
  review_count: number;
  store: {
    name: string;
    type: 'official' | 'flagship' | 'regular';
    rating: number;
  };
  tags: string[];
  attributes: Record<string, string>;
}
```

## 4. 字段来源说明

| 字段 | 来源 / 生成方式 |
| --- | --- |
| `title` | 基础 Mock 模板或公开样例数据标题 |
| `image_url` | 基础 Mock 示例 URL 或公开样例数据图片 URL |
| `price` | 基础 Mock 价格或公开样例 INR 价格按固定汇率换算的演示人民币价格 |
| `original_price` | 来源数据原价或按演示规则生成 |
| `category` | 基础 Mock 模板或标题规则推断 |
| `brand` / `model` / `color` / `size` | 从标题、规格或规则中提取 |
| `platform` | 本地演示平台，用稳定哈希分配到 taobao/jd/pdd |
| `store` | 本地演示店铺信息，用稳定规则补齐 |
| `sales` | 本地演示销量，用稳定规则补齐 |
| `rating` / `review_count` | 来源数据评分/评论数或 Mock 规则生成 |
| `tags` | 兼容字段，当前不模拟不存在的标签 |
| `attributes.source_link` | 原始公开样例数据链接，仅作溯源 |
| `product_url` | 稳定生成的模拟购物链接，用于业务闭环演示 |

## 5. 模拟和真实边界

- 模拟平台 `taobao`、`jd`、`pdd` 用于跨平台比价演示，不代表真实平台库存。
- 价格为演示价格，公开样例数据中的外币价格会按固定汇率换算，不代表实时商品价格。
- 销量、店铺类型、部分平台字段为稳定规则补齐。
- `product_url` 为模拟链接，格式为：

```text
https://demo.snap2price.example/{platform}/products/{id}
```

- 原始公开数据中的链接保留在 `attributes.source_link`，用于说明数据来源，不作为前端默认购物入口。
- 项目没有编写电商爬虫，也没有绕过平台规则采集数据。

## 6. 数据导入 PostgreSQL

```powershell
cd D:\AI_byte_class
Get-Content .\backend\sql\001_product_schema.sql | docker exec -i ai-byte-postgres psql -U postgres -d product_ai

cd D:\AI_byte_class\backend
npm run db:import:mock
```

验证：

```powershell
docker exec -it ai-byte-postgres psql -U postgres -d product_ai -c "select count(*) from products;"
```

通过标准：商品数大于 0，当前演示数据约 3620 条。

## 7. 样例商品

```json
{
  "id": "b546408a-46f2-4f3f-b3bb-6d0efe4d97a9",
  "platform": "taobao",
  "title": "Apple iPhone 15 原色钛金属 淘宝旗舰店",
  "category": "手机",
  "brand": "Apple",
  "model": "iPhone 15",
  "price": 10040,
  "original_price": 10642,
  "color": "原色钛金属",
  "size": null,
  "image_url": "https://example.com/mock/手机/Apple-iPhone 15-1.jpg",
  "product_url": "https://demo.snap2price.example/taobao/products/b546408a-46f2-4f3f-b3bb-6d0efe4d97a9",
  "sales": 77809,
  "rating": 4.3,
  "review_count": 1938,
  "store": {
    "name": "Apple旗舰店",
    "type": "flagship",
    "rating": 4.8
  },
  "tags": [],
  "attributes": {
    "platform_label": "淘宝",
    "warranty": "官方保修",
    "source": "mock"
  }
}
```
