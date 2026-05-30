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
- params must match the action.
- Do not generate history price trend cards because no historical price series is provided.`
};
