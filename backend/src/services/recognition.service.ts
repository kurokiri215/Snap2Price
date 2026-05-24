import { randomUUID } from 'node:crypto';

import type { DataSource } from '../data/sources/interface.js';
import { aiProvider } from '../ai/providers/index.js';
import type { AIProvider } from '../ai/providers/types.js';
import type { Product, ProductAttributes } from '../schemas/product.js';
import { buildProductStats } from './productStats.service.js';

export interface RecognitionResult {
  sessionId: string;
  attributes: ProductAttributes;
  products: Product[];
  stats: ReturnType<typeof buildProductStats>;
}

export class RecognitionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly provider: AIProvider = aiProvider
  ) {}

  async recognize(image: string, sessionId?: string): Promise<RecognitionResult> {
    const attributes = await this.provider.recognizeProduct(image);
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
