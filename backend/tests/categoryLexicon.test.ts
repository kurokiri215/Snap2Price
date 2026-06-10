import { describe, expect, it } from 'vitest';

import type { Product } from '../src/schemas/product.js';
import { applyCategoryLexiconGuard, expandCategoryLexiconTerms } from '../src/services/categoryLexicon.service.js';

describe('category lexicon guard', () => {
  it('filters obvious accessories from primary category intent', () => {
    const products = [
      makeProduct({
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Apple iPhone 15 smartphone',
        category: '手机',
        price: 5999
      }),
      makeProduct({
        id: '00000000-0000-4000-8000-000000000002',
        title: 'iPhone tempered glass screen protector',
        category: '手机配件',
        price: 25
      })
    ];

    const guarded = applyCategoryLexiconGuard(products, {
      category: '手机',
      keywords: ['iPhone']
    });

    expect(guarded).toHaveLength(1);
    expect(guarded[0].category).toBe('手机');
  });

  it('keeps explicit accessory intent available', () => {
    const products = [
      makeProduct({
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Apple iPhone 15 smartphone',
        category: '手机',
        price: 5999
      }),
      makeProduct({
        id: '00000000-0000-4000-8000-000000000002',
        title: 'iPhone tempered glass screen protector',
        category: '手机配件',
        price: 25
      })
    ];

    const guarded = applyCategoryLexiconGuard(products, {
      keywords: ['iPhone screen protector']
    });

    expect(guarded.some((product) => product.category === '手机配件')).toBe(true);
  });

  it('expands known category terms for local mock search', () => {
    expect(expandCategoryLexiconTerms(['MacBook'])).toContain('电脑');
    expect(expandCategoryLexiconTerms(['watch strap'])).toContain('数码配件');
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
    product_url: 'https://demo.snap2price.example/test/products/product',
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
