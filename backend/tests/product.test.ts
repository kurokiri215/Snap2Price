import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('product API', () => {
  it('recognizes a mock product and returns products', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/recognize')
      .send({ image: 'mock iphone product image' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.attributes.category).toBe('手机');
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(response.body.data.stats.totalCount).toBe(response.body.data.products.length);
    expect(response.body.data.stats.platformStats).toBeDefined();
  });

  it('searches mock products by category and brand', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/search')
      .send({ category: '电脑', brand: 'Apple', limit: 10 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(response.body.data.products.every((product: { category: string; brand: string }) => product.category === '电脑' && product.brand === 'Apple')).toBe(true);
  });

  it('sorts mock products by price ascending', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/sort')
      .send({ category: '手机', sortBy: 'price', order: 'asc', limit: 10 })
      .expect(200);

    const products = response.body.data.products as Array<{ price: number }>;
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((product, index) => index === 0 || product.price >= products[index - 1].price)).toBe(true);
    expect(response.body.data.stats.lowestPrice).toBe(products[0].price);
  });
});
