import { suggestionCardSchema, type Platform, type Product, type SuggestionCard } from '../schemas/product.js';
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
  primaryCategory: string | null;
  primaryBrand: string | null;
  primaryColor: string | null;
  primarySize: string | null;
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
  },
  {
    type: 'attribute_filter',
    create: ({ products, stats }) => {
      if (products.length < 4) return null;
      const filters = [
        stats.primaryColor ? { field: 'color', value: stats.primaryColor } : null,
        stats.primaryBrand ? { field: 'brand', value: stats.primaryBrand } : null,
        stats.primarySize ? { field: 'size', value: stats.primarySize } : null
      ].filter(
        (filter): filter is { field: 'color' | 'brand' | 'size'; value: string } =>
          filter !== null
      );
      if (filters.length === 0) return null;

      const selectedFilter = filters[0];

      return {
        type: 'attribute_filter',
        title: '筛选：颜色/品牌/尺码',
        description: `推荐先按${localizedFilterLabel(selectedFilter.field, selectedFilter.value)}收窄当前结果`,
        action: 'filter',
        params: { filters: [selectedFilter] },
        priority: 4
      };
    }
  },
  {
    type: 'similar_style',
    create: ({ products, stats }) => {
      if (products.length < 2 || !stats.primaryCategory) return null;
      const keywords = [stats.primaryCategory, stats.primaryColor].filter(
        (value): value is string => Boolean(value)
      );

      return {
        type: 'similar_style',
        title: '相似风格推荐',
        description: stats.primaryColor
          ? `查看更多 ${stats.primaryColor}${stats.primaryCategory} 相关商品`
          : `查看更多 ${stats.primaryCategory} 类相似商品`,
        action: 'search',
        params: {
          strategy: 'similar_style',
          category: stats.primaryCategory,
          keywords,
          limit: 50
        },
        priority: 3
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
  const strategySuggestions = generateSuggestions(products, limit);

  if (provider?.generateSuggestions) {
    try {
      const suggestions = validateProviderSuggestions(await provider.generateSuggestions(products));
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

function validateProviderSuggestions(suggestions: unknown[]): SuggestionCard[] {
  return suggestions
    .map((suggestion) => suggestionCardSchema.safeParse(suggestion))
    .filter((result): result is { success: true; data: SuggestionCard } => result.success)
    .map((result) => result.data);
}

function dedupeSuggestions(suggestions: SuggestionCard[]): SuggestionCard[] {
  const seen = new Set<string>();
  return suggestions.filter((suggestion) => {
    const key = suggestion.type;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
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
    hotPick: [...products].sort((left, right) => right.sales - left.sales)[0] ?? null,
    primaryCategory: mostCommon(products.map((product) => product.category)),
    primaryBrand: mostCommon(products.map((product) => product.brand)),
    primaryColor: mostCommon(products.map((product) => product.color)),
    primarySize: mostCommon(products.map((product) => product.size))
  };
}

function mostCommon(values: Array<string | null>): string | null {
  const counts = values.reduce<Record<string, number>>((result, value) => {
    const normalized = value?.trim();
    if (!normalized) return result;
    result[normalized] = (result[normalized] ?? 0) + 1;
    return result;
  }, {});

  return (
    Object.entries(counts).sort(
      ([leftValue, leftCount], [rightValue, rightCount]) =>
        rightCount - leftCount || leftValue.localeCompare(rightValue)
    )[0]?.[0] ?? null
  );
}

function localizedFilterLabel(field: string, value: string): string {
  const labels: Record<string, string> = {
    color: '颜色',
    brand: '品牌',
    size: '尺码'
  };

  return `${labels[field] ?? field}${value}`;
}
