import type { Platform, Product, SuggestionCard } from '../schemas/product.js';
import type { AIProvider } from '../ai/providers/types.js';

interface SuggestionContext {
  products: Product[];
  stats: SuggestionStats;
}

interface SuggestionStats {
  lowestPrice: number | null;
  officialCount: number;
  flagshipCount: number;
  highRatingCount: number;
  platformCounts: Partial<Record<Platform, number>>;
  hotPick: Product | null;
}

interface SuggestionStrategy {
  readonly type: string;
  create(context: SuggestionContext): SuggestionCard | null;
}

const strategies: SuggestionStrategy[] = [
  {
    type: 'broaden_search',
    create: ({ products }) => {
      if (products.length > 0) return null;
      return {
        type: 'broaden_search',
        title: '放宽筛选条件',
        description: '当前没有匹配商品，建议减少品牌、颜色或价格限制',
        action: 'search',
        params: {},
        priority: 5
      };
    }
  },
  {
    type: 'price_compare',
    create: ({ products, stats }) => {
      if (products.length < 2 || stats.lowestPrice === null) return null;
      return {
        type: 'price_compare',
        title: '查看同款低价',
        description: `为您找到最低价 ${stats.lowestPrice} 元的同类商品`,
        action: 'sort',
        params: { sortBy: 'price', order: 'asc' },
        priority: 5
      };
    }
  },
  {
    type: 'official_store',
    create: ({ stats }) => {
      if (stats.officialCount === 0) return null;
      return {
        type: 'official_store',
        title: '只看官方店',
        description: `当前结果中有 ${stats.officialCount} 个官方店商品`,
        action: 'filter',
        params: { store_type: 'official' },
        priority: 4
      };
    }
  },
  {
    type: 'hot_pick',
    create: ({ stats }) => {
      if (!stats.hotPick) return null;
      return {
        type: 'hot_pick',
        title: '热销优先',
        description: `热销商品销量最高达到 ${stats.hotPick.sales} 件`,
        action: 'sort',
        params: { sortBy: 'sales', order: 'desc' },
        priority: 3
      };
    }
  },
  {
    type: 'high_rating',
    create: ({ stats }) => {
      if (stats.highRatingCount === 0) return null;
      return {
        type: 'high_rating',
        title: '优先看高评分',
        description: `有 ${stats.highRatingCount} 个商品评分不低于 4.7`,
        action: 'filter',
        params: { ratingMin: 4.7 },
        priority: 3
      };
    }
  },
  {
    type: 'platform_compare',
    create: ({ stats }) => {
      const platformCount = Object.keys(stats.platformCounts).length;
      if (platformCount < 2) return null;
      return {
        type: 'platform_compare',
        title: '跨平台比价',
        description: `当前结果覆盖 ${platformCount} 个平台，可以先按低价查看差异`,
        action: 'sort',
        params: { sortBy: 'price', order: 'asc', groupBy: 'platform' },
        priority: 2
      };
    }
  }
];

export function generateSuggestions(products: Product[], limit = 5): SuggestionCard[] {
  const context: SuggestionContext = {
    products,
    stats: buildSuggestionStats(products)
  };

  return strategies
    .map((strategy) => strategy.create(context))
    .filter((card): card is SuggestionCard => card !== null)
    .sort((left, right) => right.priority - left.priority)
    .slice(0, limit);
}

export async function generateSuggestionsWithProvider(
  products: Product[],
  provider?: AIProvider,
  limit = 5
): Promise<SuggestionCard[]> {
  if (provider?.generateSuggestions) {
    try {
      const suggestions = await provider.generateSuggestions(products);
      if (suggestions.length > 0) {
        return suggestions
          .sort((left, right) => right.priority - left.priority)
          .slice(0, limit);
      }
    } catch {
      return generateSuggestions(products, limit);
    }
  }

  return generateSuggestions(products, limit);
}

function buildSuggestionStats(products: Product[]): SuggestionStats {
  return {
    lowestPrice: products.length > 0 ? Math.min(...products.map((product) => product.price)) : null,
    officialCount: products.filter((product) => product.store.type === 'official').length,
    flagshipCount: products.filter((product) => product.store.type === 'flagship').length,
    highRatingCount: products.filter((product) => product.rating >= 4.7).length,
    platformCounts: products.reduce<Partial<Record<Platform, number>>>((counts, product) => {
      counts[product.platform] = (counts[product.platform] ?? 0) + 1;
      return counts;
    }, {}),
    hotPick: [...products].sort((left, right) => right.sales - left.sales)[0] ?? null
  };
}
