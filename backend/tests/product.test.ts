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

  it('recalls products with fuzzy and synonym keywords', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/search')
      .send({ keywords: ['智能手机', '苹果'], limit: 10 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(
      response.body.data.products.every(
        (product: { category: string; brand: string }) =>
          product.category === '手机' && product.brand === 'Apple'
      )
    ).toBe(true);
  });

  it('keeps phone accessories out of phone handset results', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/search')
      .send({ category: '手机', keywords: ['iPhone'], limit: 30 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(
      response.body.data.products.every(
        (product: { category: string }) => product.category === '手机'
      )
    ).toBe(true);
  });

  it('can still find phone accessories when the user asks for accessories', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/search')
      .send({ keywords: ['iPhone', 'screen protector'], limit: 10 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(
      response.body.data.products.some(
        (product: { category: string }) => product.category === '手机配件'
      )
    ).toBe(true);
  });

  it('recalls laptop products from natural LLM-style keywords', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/search')
      .send({ keywords: ['笔记本电脑'], limit: 10 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.products.length).toBeGreaterThan(0);
    expect(
      response.body.data.products.every(
        (product: { category: string }) => product.category === '电脑'
      )
    ).toBe(true);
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

  it('corrects product attributes and refreshes products', async () => {
    const response = await request(createApp())
      .post('/api/v1/product/correct')
      .send({
        attributes: {
          category: '手机',
          brand: 'Apple',
          model: null,
          color: null,
          size: null,
          price_range: { min: 1000, max: 15000 },
          keywords: ['手机'],
          confidence: 0.7
        },
        attribute: 'brand',
        value: '华为'
      })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.attributes.brand).toBe('华为');
    expect(response.body.data.products.every((product: { brand: string }) => product.brand === '华为')).toBe(true);
  });
});
