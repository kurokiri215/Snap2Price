import { randomUUID } from 'node:crypto';

import type { DataSource } from '../data/sources/interface.js';
import { aiProvider } from '../ai/providers/index.js';
import { MockAIProvider } from '../ai/providers/mock.provider.js';
import type { AIProvider } from '../ai/providers/types.js';
import type { ProductAttributes } from '../schemas/product.js';
import { buildProductStats } from './productStats.service.js';
import {
  productsWithMatchDetails,
  searchProductsWithScoring,
  type ProductSearchResult,
  type ProductWithMatchDetails
} from './search.service.js';

export interface RecognitionResult {
  sessionId: string;
  attributes: ProductAttributes;
  products: ProductWithMatchDetails[];
  stats: ReturnType<typeof buildProductStats>;
  search: ProductSearchResult['meta'];
  ai: RecognitionAIInfo;
}

export interface RecognitionAIInfo {
  requestedMode: 'mock' | 'llm';
  activeProvider: AIProvider['name'];
  usedFallback: boolean;
  fallbackReason: string | null;
}

export class RecognitionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly provider: AIProvider = aiProvider
  ) {}

  async recognize(
    image: string,
    sessionId?: string,
    provider: AIProvider = this.provider,
    requestedMode: RecognitionAIInfo['requestedMode'] = provider.name === 'llm' ? 'llm' : 'mock',
    setupFallbackReason: string | null = null
  ): Promise<RecognitionResult> {
    const recognition = await recognizeWithFallback(image, provider, requestedMode, setupFallbackReason);
    const attributes = recognition.attributes;
    const searchResult = await searchProductsWithScoring(
      this.dataSource,
      {
        keywords: attributes.keywords,
        category: attributes.category,
        brand: attributes.brand ?? undefined,
        model: attributes.model ?? undefined,
        color: attributes.color ?? undefined,
        limit: 50
      },
      { softAttributes: true }
    );

    return {
      sessionId: sessionId ?? randomUUID(),
      attributes,
      products: productsWithMatchDetails(searchResult),
      stats: buildProductStats(searchResult.products),
      search: searchResult.meta,
      ai: recognition.ai
    };
  }
}

async function recognizeWithFallback(
  image: string,
  provider: AIProvider,
  requestedMode: RecognitionAIInfo['requestedMode'],
  setupFallbackReason: string | null
): Promise<{ attributes: ProductAttributes; ai: RecognitionAIInfo }> {
  if (setupFallbackReason) {
    return {
      attributes: await new MockAIProvider().recognizeProduct(image),
      ai: {
        requestedMode,
        activeProvider: 'mock',
        usedFallback: true,
        fallbackReason: setupFallbackReason
      }
    };
  }

  try {
    return {
      attributes: await provider.recognizeProduct(image),
      ai: {
        requestedMode,
        activeProvider: provider.name,
        usedFallback: false,
        fallbackReason: null
      }
    };
  } catch (error) {
    return {
      attributes: await new MockAIProvider().recognizeProduct(image),
      ai: {
        requestedMode,
        activeProvider: 'mock',
        usedFallback: true,
        fallbackReason: error instanceof Error ? error.message : 'Vision LLM request failed'
      }
    };
  }
}
