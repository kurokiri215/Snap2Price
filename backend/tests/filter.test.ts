import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('POST /api/v1/filter/parse', () => {
  it('parses a Chinese price and color filter', async () => {
    const response = await request(createApp())
      .post('/api/v1/filter/parse')
      .send({ query: '5000元以内黑色Apple' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.conditions).toMatchObject({
      price: { max: 5000 },
      color: '黑色',
      brand: 'Apple'
    });
    expect(response.body.data.products.every((product: { price: number; color: string; brand: string }) => product.price <= 5000 && product.color === '黑色' && product.brand === 'Apple')).toBe(true);
  });
});

