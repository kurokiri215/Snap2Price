import { describe, expect, it } from 'vitest';

import type { DataSource, SearchParams } from '../src/data/sources/interface.js';
import type { Product } from '../src/schemas/product.js';
import { searchProductsWithScoring } from '../src/services/search.service.js';

const products: Product[] = [
  makeProduct({
    id: '00000000-0000-4000-8000-000000000001',
    title: 'Apple iPhone 15 blue phone',
    category: 'phone',
    brand: 'Apple',
    model: 'iPhone 15',
    color: 'blue',
    price: 5999,
    tags: ['smartphone', 'ios']
  }),
  makeProduct({
    id: '00000000-0000-4000-8000-000000000002',
    title: 'Apple MacBook Air laptop',
    category: 'computer',
    brand: 'Apple',
    model: 'MacBook Air',
    color: 'silver',
    price: 7999,
    tags: ['laptop']
  }),
  makeProduct({
    id: '00000000-0000-4000-8000-000000000003',
    title: 'Budget Android phone',
    category: 'phone',
    brand: 'Acme',
    model: 'A1',
    color: 'black',
    price: 999,
    tags: ['smartphone', 'android']
  })
];

const dataSource: DataSource = {
  name: 'test',
  async search(params: SearchParams) {
    return products.slice(0, params.limit ?? products.length);
  },
  async getProductById(id: string) {
    return products.find((product) => product.id === id) ?? null;
  }
};

describe('searchProductsWithScoring', () => {
  it('scores matches across product fields', async () => {
    const result = await searchProductsWithScoring(dataSource, {
      keywords: ['smartphone'],
      brand: 'Apple',
      limit: 2
    });

    expect(result.products[0].title).toContain('iPhone');
    expect(result.matches[0].reasons.length).toBeGreaterThan(0);
    expect(result.meta.relaxed).toBe(false);
  });

  it('relaxes over-specific attribute filters when recall is empty', async () => {
    const result = await searchProductsWithScoring(dataSource, {
      category: 'phone',
      brand: 'MissingBrand',
      keywords: ['smartphone'],
      limit: 5
    });

    expect(result.products.length).toBeGreaterThan(0);
    expect(result.meta.relaxed).toBe(true);
    expect(result.meta.relaxedFields).toContain('brand');
  });

  it('keeps explicit hard filters for price and store type', async () => {
    const result = await searchProductsWithScoring(dataSource, {
      keywords: ['phone'],
      priceMax: 1200,
      storeType: 'official',
      limit: 5
    });

    expect(result.products).toHaveLength(1);
    expect(result.products[0].brand).toBe('Acme');
  });
});

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: '00000000-0000-4000-8000-000000000000',
    platform: 'taobao',
    title: 'Product',
    category: 'general',
    brand: null,
    model: null,
    price: 100,
    original_price: null,
    color: null,
    size: null,
    image_url: 'https://example.com/product.jpg',
    sales: 100,
    rating: 4.5,
    review_count: 10,
    store: {
      name: 'Demo Official Store',
      type: 'official',
      rating: 4.7
    },
    tags: [],
    attributes: {},
    ...overrides
  };
}
