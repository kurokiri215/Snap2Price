import type { Product, SuggestionCard } from '../schemas/product.js';

export function generateSuggestions(products: Product[]): SuggestionCard[] {
  if (products.length === 0) {
    return [
      {
        type: 'broaden_search',
        title: '放宽筛选条件',
        description: '当前没有匹配商品，建议减少品牌、颜色或价格限制',
        action: 'search',
        params: {},
        priority: 5
      }
    ];
  }

  const lowestPrice = Math.min(...products.map((product) => product.price));
  const officialCount = products.filter((product) => product.store.type === 'official').length;
  const hotPick = [...products].sort((a, b) => b.sales - a.sales)[0];

  return [
    {
      type: 'price_compare',
      title: '查看同款低价',
      description: `为您找到最低价 ${lowestPrice} 元的同类商品`,
      action: 'sort',
      params: { sortBy: 'price', order: 'asc' },
      priority: 5
    },
    {
      type: 'official_store',
      title: '只看官方店',
      description: `当前结果中有 ${officialCount} 个官方店商品`,
      action: 'filter',
      params: { store_type: 'official' },
      priority: 4
    },
    {
      type: 'hot_pick',
      title: '热销优先',
      description: `热销商品销量最高达到 ${hotPick.sales} 件`,
      action: 'sort',
      params: { sortBy: 'sales', order: 'desc' },
      priority: 3
    }
  ];
}

