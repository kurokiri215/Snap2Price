import type { ProductAttributes } from '../../schemas/product.js';
import type { AIProvider } from './types.js';

export interface VolcengineAIProviderConfig {
  accessKey: string;
  secretKey: string;
  endpoint: string;
  region: string;
}

export class VolcengineAIProvider implements AIProvider {
  readonly name = 'volcengine';

  constructor(private readonly config: VolcengineAIProviderConfig) {}

  async recognizeProduct(_image: string): Promise<ProductAttributes> {
    throw new Error(
      `Volcengine AI provider is configured for ${this.config.region}, but the signed API client is not implemented yet. Use AI_PROVIDER=mock until credentials and model endpoints are available.`
    );
  }
}
