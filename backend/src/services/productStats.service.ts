import type { Product } from '../schemas/product.js';

export interface ProductStats {
  totalCount: number;
  platformCount: Record<string, number>;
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
      lowestPrice: null,
      averagePrice: null
    };
  }

  const prices = products.map((product) => product.price);

  return {
    totalCount: products.length,
    platformCount,
    lowestPrice: Math.min(...prices),
    averagePrice: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
  };
}

