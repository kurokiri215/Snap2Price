import { describe, expect, it } from 'vitest';

import { ProductCatalog } from '../src/data/productCatalog.js';
import type { Product } from '../src/schemas/product.js';

const products: Product[] = [
  makeProduct({
    id: '00000000-0000-4000-8000-000000000101',
    title: 'Apple iPhone 15 黑色',
    category: '手机',
    brand: 'Apple',
    model: 'iPhone 15',
    color: '黑色',
    price: 5999,
    store: { name: 'Apple 官方店', type: 'official', rating: 4.9 }
  }),
  makeProduct({
    id: '00000000-0000-4000-8000-000000000102',
    title: '华为 Mate 60 白色',
    category: '手机',
    brand: '华为',
    model: 'Mate 60',
    color: '白色',
    price: 4999
  }),
  makeProduct({
    id: '00000000-0000-4000-8000-000000000103',
    title: 'Apple MacBook Air 银色',
    category: '电脑',
    brand: 'Apple',
    model: 'MacBook Air',
    color: '银色',
    price: 7999
  })
];

describe('ProductCatalog', () => {
  it('uses indexed fields to narrow product search', () => {
    const catalog = new ProductCatalog(products);

    const result = catalog.search({
      category: '手机',
      brand: 'Apple',
      color: '黑色',
      storeType: 'official',
      limit: 10
    });

    expect(result).toHaveLength(1);
    expect(result[0].title).toContain('iPhone');
  });

  it('keeps keyword synonym matching after indexing', () => {
    const catalog = new ProductCatalog(products);

    const result = catalog.search({
      keywords: ['智能手机', '苹果'],
      limit: 10
    });

    expect(result.map((product) => product.id)).toContain('00000000-0000-4000-8000-000000000101');
  });

  it('returns product by id from the catalog map', () => {
    const catalog = new ProductCatalog(products);

    expect(catalog.getProductById('00000000-0000-4000-8000-000000000103')?.model).toBe('MacBook Air');
    expect(catalog.getProductById('00000000-0000-4000-8000-000000000999')).toBeNull();
  });
});

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: '00000000-0000-4000-8000-000000000100',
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
      name: 'Demo Store',
      type: 'regular',
      rating: 4.7
    },
    tags: [],
    attributes: {},
    ...overrides
  };
}
