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
});

