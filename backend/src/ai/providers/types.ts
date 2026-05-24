import type { ProductAttributes } from '../../schemas/product.js';

export interface AIProvider {
  readonly name: 'mock' | 'volcengine';
  recognizeProduct(image: string): Promise<ProductAttributes>;
}
