import type { FilterConditions, Product, ProductAttributes, SuggestionCard } from '../../schemas/product.js';

export interface AIProvider {
  readonly name: 'mock' | 'volcengine' | 'llm';
  recognizeProduct(image: string): Promise<ProductAttributes>;
  parseFilterQuery?(query: string): Promise<FilterConditions>;
  generateSuggestions?(products: Product[]): Promise<SuggestionCard[]>;
}
