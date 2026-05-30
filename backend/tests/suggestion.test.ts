import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('POST /api/v1/suggestion/generate', () => {
  it('returns executable suggestion cards', async () => {
    const response = await request(createApp())
      .post('/api/v1/suggestion/generate')
      .send({ category: '手机', limit: 20 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(response.body.data.suggestions.length).toBeLessThanOrEqual(5);
    expect(response.body.data.suggestions[0]).toMatchObject({
      action: 'sort',
      priority: 5
    });
    expect(response.body.data.suggestions.map((item: { type: string }) => item.type)).toEqual(
      expect.arrayContaining([
        'price_compare',
        'official_store',
        'attribute_filter',
        'similar_style',
        'hot_pick'
      ])
    );

    const officialStore = response.body.data.suggestions.find(
      (item: { type: string }) => item.type === 'official_store'
    );
    expect(officialStore.params.store_types).toEqual(['official', 'flagship']);

    const similarStyle = response.body.data.suggestions.find(
      (item: { type: string }) => item.type === 'similar_style'
    );
    expect(similarStyle.action).toBe('search');
    expect(similarStyle.params.category).toBe('手机');
  });

  it('uses provided products when generating suggestion cards', async () => {
    const searchResponse = await request(createApp())
      .post('/api/v1/product/search')
      .send({ category: '手机', brand: 'Apple', priceMax: 5000, limit: 8 })
      .expect(200);

    const response = await request(createApp())
      .post('/api/v1/suggestion/generate')
      .send({
        products: searchResponse.body.data.products,
        runtime: { dataSource: 'mock', text: { mode: 'mock' } }
      })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.suggestions.length).toBeGreaterThan(0);
  });
});
