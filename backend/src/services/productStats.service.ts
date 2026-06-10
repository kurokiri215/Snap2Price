import type { Product } from '../schemas/product.js';

export interface PlatformPriceStats {
  count: number;
  lowestPrice: number;
  averagePrice: number;
}

export interface ProductStats {
  totalCount: number;
  platformCount: Record<string, number>;
  platformStats: Record<string, PlatformPriceStats>;
  lowestPrice: number | null;
  averagePrice: number | null;
}

export function buildProductStats(products: Product[]): ProductStats {
  const platformCount = products.reduce<Record<string, number>>((stats, product) => {
    stats[product.platform] = (stats[product.platform] ?? 0) + 1;
    return stats;
  }, {});

  if (products.length === 0) {
    return {
      totalCount: 0,
      platformCount,
      platformStats: {},
      lowestPrice: null,
      averagePrice: null
    };
  }

  const prices = products.map((product) => product.price);
  const platformStats = buildPlatformStats(products);

  return {
    totalCount: products.length,
    platformCount,
    platformStats,
    lowestPrice: Math.min(...prices),
    averagePrice: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
  };
}

function buildPlatformStats(products: Product[]): Record<string, PlatformPriceStats> {
  const grouped = products.reduce<Record<string, number[]>>((stats, product) => {
    stats[product.platform] = [...(stats[product.platform] ?? []), product.price];
    return stats;
  }, {});

  return Object.fromEntries(
    Object.entries(grouped).map(([platform, prices]) => [
      platform,
      {
        count: prices.length,
        lowestPrice: Math.min(...prices),
        averagePrice: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
      }
    ])
  );
}
