import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';
import { generateSuggestionsWithProvider } from '../src/services/suggestion.service.js';
import type { Product } from '../src/schemas/product.js';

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

  it('keeps deterministic official store counts ahead of LLM suggestions', async () => {
    const products = [
      testProduct('official-1', 'official'),
      testProduct('flagship-1', 'flagship'),
      testProduct('regular-1', 'regular')
    ];
    const suggestions = await generateSuggestionsWithProvider(
      products,
      {
        name: 'llm',
        async recognizeProduct() {
          throw new Error('not used');
        },
        async generateSuggestions() {
          return [
            {
              type: 'official_store',
              title: '只看官方/旗舰店',
              description: '当前结果中有 99 个官方或旗舰店商品',
              action: 'search',
              params: { store_type: 'official' },
              priority: 5
            }
          ] as any;
        }
      },
      5
    );

    const officialStore = suggestions.find((item) => item.type === 'official_store');
    expect(officialStore).toMatchObject({
      action: 'filter',
      params: { store_types: ['official', 'flagship'] }
    });
    expect(officialStore?.description).toContain('2');
  });

  it('drops LLM suggestion cards whose params do not match the action', async () => {
    const suggestions = await generateSuggestionsWithProvider(
      [testProduct('official-1', 'official'), testProduct('regular-1', 'regular')],
      {
        name: 'llm',
        async recognizeProduct() {
          throw new Error('not used');
        },
        async generateSuggestions() {
          return [
            {
              type: 'bad_sort_filter_mix',
              title: 'Invalid card',
              description: 'This card mixes filter params into a sort action.',
              action: 'sort',
              params: { store_types: ['official'] },
              priority: 5
            },
            {
              type: 'valid_llm_rating',
              title: '优先看高评分',
              description: '当前结果可按评分收窄。',
              action: 'filter',
              params: { ratingMin: 4.7 },
              priority: 2
            }
          ] as any;
        }
      },
      10
    );

    expect(suggestions.map((item) => item.type)).not.toContain('bad_sort_filter_mix');
    expect(suggestions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'valid_llm_rating',
          action: 'filter',
          params: { ratingMin: 4.7 }
        })
      ])
    );
  });
});

function testProduct(id: string, storeType: Product['store']['type']): Product {
  return {
    id,
    platform: 'taobao',
    title: `Test product ${id}`,
    category: '手机',
    brand: 'Apple',
    model: 'iPhone',
    price: 4999,
    original_price: null,
    color: null,
    size: null,
    image_url: 'https://example.com/product.jpg',
    product_url: `https://demo.snap2price.example/test/products/${id}`,
    sales: 100,
    rating: 4.8,
    review_count: 10,
    store: {
      name: `Store ${id}`,
      type: storeType,
      rating: 4.8
    },
    tags: [],
    attributes: {}
  };
}
