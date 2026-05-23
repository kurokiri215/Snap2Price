import { randomUUID } from 'node:crypto';

import type { Product, ProductAttributes } from '../schemas/product.js';
import type { DataSource } from '../data/sources/interface.js';
import { buildProductStats } from './productStats.service.js';

export interface RecognitionResult {
  sessionId: string;
  attributes: ProductAttributes;
  products: Product[];
  stats: ReturnType<typeof buildProductStats>;
}

export class RecognitionService {
  constructor(private readonly dataSource: DataSource) {}

  async recognize(image: string, sessionId?: string): Promise<RecognitionResult> {
    const attributes = inferMockAttributes(image);
    const products = await this.dataSource.search({
      keywords: attributes.keywords,
      category: attributes.category,
      brand: attributes.brand ?? undefined,
      color: attributes.color ?? undefined,
      limit: 50
    });

    return {
      sessionId: sessionId ?? randomUUID(),
      attributes,
      products,
      stats: buildProductStats(products)
    };
  }
}

function inferMockAttributes(image: string): ProductAttributes {
  const lowered = image.toLowerCase();

  if (lowered.includes('shoe') || lowered.includes('nike') || lowered.includes('adidas')) {
    return {
      category: '鞋服',
      brand: lowered.includes('adidas') ? 'Adidas' : 'Nike',
      model: null,
      color: lowered.includes('black') ? '黑色' : null,
      size: null,
      price_range: { min: 200, max: 2000 },
      keywords: ['鞋服'],
      confidence: 0.72
    };
  }

  if (lowered.includes('macbook') || lowered.includes('laptop') || lowered.includes('computer')) {
    return {
      category: '电脑',
      brand: lowered.includes('lenovo') ? '联想' : 'Apple',
      model: lowered.includes('macbook') ? 'MacBook' : null,
      color: null,
      size: null,
      price_range: { min: 3000, max: 30000 },
      keywords: ['电脑'],
      confidence: 0.76
    };
  }

  return {
    category: '手机',
    brand: lowered.includes('huawei') ? '华为' : lowered.includes('xiaomi') ? '小米' : 'Apple',
    model: lowered.includes('iphone') ? 'iPhone' : null,
    color: lowered.includes('black') ? '黑色' : null,
    size: null,
    price_range: { min: 1000, max: 15000 },
    keywords: ['手机'],
    confidence: 0.7
  };
}

