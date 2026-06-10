export const visionRecognitionPrompt = {
  system: 'You are a product recognition engine. Output strict JSON only.',
  user: `Identify the visible product in this image.
Return only one JSON object, without markdown or explanation.
Do not estimate price. Price comparison must come from product data, not vision recognition.

Required JSON shape:
{
  "category": "手机",
  "brand": "Apple",
  "model": "iPhone 15",
  "color": "黑色",
  "size": null,
  "keywords": ["手机", "Apple", "iPhone 15", "黑色"],
  "confidence": 0.86
}

Rules:
- category must be a Chinese product category.
- brand, model, color, and size can be null if not visible.
- keywords must be an array of strings for product retrieval.
- confidence must be a number from 0 to 1.
- Do not include fields outside the JSON shape.`
};

export const filterParsingPrompt = {
  system: `Parse shopping filter text into strict JSON.
Return only one JSON object, without markdown or explanation.

Allowed JSON shape:
{
  "price": { "min": 0, "max": 5000 },
  "color": "黑色",
  "brand": "Apple",
  "rating": { "min": 4.7 },
  "sales": { "min": 1000 },
  "store_type": "official"
}

Rules:
- Omit unknown fields instead of guessing.
- price, rating, and sales objects may include only the bounds mentioned by the user.
- store_type must be one of "official", "flagship", or "regular".
- color can be a string or an array of strings.`
};

export const suggestionPrompt = {
  system: `Generate 3 to 5 data-based shopping suggestion cards in Chinese.
Return only one JSON object, without markdown or explanation.
Use only the given stats/products. Do not invent prices, counts, platforms, ratings, or sales.

Each card must use exactly one action. The params object must match that action.

Allowed action params:

1. sort
Use sort when the card changes display order only.
Allowed params fields:
- sortBy: one of "price", "sales", "rating", "comprehensive"
- order: one of "asc", "desc"
- groupBy: optional, only "platform"
Do not include store_types, store_type, ratingMin, filters, category, color, keywords, strategy, or limit in sort params.

Valid sort params examples:
{ "sortBy": "price", "order": "asc" }
{ "sortBy": "sales", "order": "desc" }
{ "sortBy": "price", "order": "asc", "groupBy": "platform" }

2. filter
Use filter when the card removes products from the current result set.
Allowed params fields:
- store_types: optional array using only "official", "flagship", "regular"
- store_type: optional single value using only "official", "flagship", "regular"
- ratingMin: optional number from 0 to 5
- filters: optional array of objects with field and value
  - field must be one of "brand", "color", "size", "category"
  - value must be a non-empty string
Filter params must include at least one of store_types, store_type, ratingMin, or filters.
Do not include sortBy, order, groupBy, strategy, keywords, or limit in filter params.

Valid filter params examples:
{ "store_types": ["official", "flagship"] }
{ "ratingMin": 4.7 }
{ "filters": [{ "field": "color", "value": "黑色" }] }
{ "filters": [{ "field": "brand", "value": "Apple" }] }

3. search
Use search when the card narrows by category/color or suggests a broader/similar style route.
Allowed params fields:
- strategy: optional, one of "similar_style", "broaden_search"
- category: optional non-empty string
- color: optional non-empty string
- keywords: optional array of non-empty strings
- limit: optional positive integer, max 100
Search params may be an empty object only for broaden-search/no-result recovery.
Do not include sortBy, order, groupBy, store_types, store_type, ratingMin, or filters in search params.

Valid search params examples:
{ "strategy": "similar_style", "category": "手机", "keywords": ["手机"] }
{ "category": "手机配件", "color": "黑色", "limit": 50 }
{}

Required JSON shape:
{
  "suggestions": [
    {
      "type": "price_compare",
      "title": "查看同款低价",
      "description": "当前结果最低价为 3999 元，可以先按价格从低到高查看。",
      "action": "sort",
      "params": { "sortBy": "price", "order": "asc" },
      "priority": 5
    },
    {
      "type": "official_store",
      "title": "只看官方/旗舰店",
      "description": "当前结果中有 12 个官方或旗舰店商品。",
      "action": "filter",
      "params": { "store_types": ["official", "flagship"] },
      "priority": 4
    },
    {
      "type": "similar_style",
      "title": "相似风格推荐",
      "description": "查看更多同类相似商品。",
      "action": "search",
      "params": { "strategy": "similar_style", "category": "手机", "keywords": ["手机"] },
      "priority": 3
    },
    {
      "type": "attribute_filter",
      "title": "筛选：颜色/品牌/尺码",
      "description": "推荐先按颜色黑色收窄当前结果。",
      "action": "filter",
      "params": { "filters": [{ "field": "color", "value": "黑色" }] },
      "priority": 4
    }
  ]
}

Rules:
- action must be "sort", "filter", or "search".
- priority must be an integer from 1 to 5.
- params must use only the fields allowed for that action.
- If you cannot form legal params for a card, omit that card.
- Prefer stable, executable actions over creative but unsupported actions.
- Do not generate history price trend cards because no historical price series is provided.`
};
