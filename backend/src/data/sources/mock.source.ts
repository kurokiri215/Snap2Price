import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { productSchema, type Product } from '../../schemas/product.js';
import type { DataSource, SearchParams } from './interface.js';

const rootDir = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));
const defaultDataPath = join(rootDir, '..', 'data', 'mock_products.json');

export class MockDataSource implements DataSource {
  readonly name = 'mock';
  private readonly products: Product[];

  constructor(dataPath = defaultDataPath) {
    const rawProducts = JSON.parse(readFileSync(dataPath, 'utf8')) as unknown[];
    this.products = rawProducts.map((product) => productSchema.parse(product));
  }

  async search(params: SearchParams): Promise<Product[]> {
    const keywords = params.keywords?.map(normalize).filter(Boolean) ?? [];
    let results = [...this.products];

    if (keywords.length > 0) {
      results = results.filter((product) => {
        const haystack = normalize(
          [
            product.title,
            product.category,
            product.brand,
            product.model,
            product.color,
            ...product.tags,
            ...Object.values(product.attributes)
          ]
            .filter(Boolean)
            .join(' ')
        );

        return keywords.some((keyword) => haystack.includes(keyword));
      });
    }

    if (params.category) {
      results = results.filter((product) => product.category === params.category);
    }

    if (params.brand) {
      results = results.filter((product) => product.brand === params.brand);
    }

    if (params.model) {
      results = results.filter((product) => product.model?.includes(params.model ?? '') ?? false);
    }

    if (params.color) {
      results = results.filter((product) => product.color === params.color);
    }

    if (params.priceMin !== undefined) {
      results = results.filter((product) => product.price >= params.priceMin!);
    }

    if (params.priceMax !== undefined) {
      results = results.filter((product) => product.price <= params.priceMax!);
    }

    return results.slice(0, params.limit ?? 50);
  }

  async getProductById(id: string): Promise<Product | null> {
    return this.products.find((product) => product.id === id) ?? null;
  }
}

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

