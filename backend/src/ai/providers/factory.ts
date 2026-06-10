import { env } from '../../config/env.js';
import type { AIProvider } from './types.js';
import { MockAIProvider } from './mock.provider.js';
import { VolcengineAIProvider } from './volcengine.provider.js';

export interface AIProviderSelection {
  configuredProvider: typeof env.AI_PROVIDER;
  activeProvider: AIProvider;
  fallbackReason: string | null;
}

export function createAIProvider(): AIProviderSelection {
  if (env.AI_PROVIDER === 'volcengine') {
    if (env.VOLCENGINE_ACCESS_KEY && env.VOLCENGINE_SECRET_KEY) {
      return {
        configuredProvider: env.AI_PROVIDER,
        activeProvider: new VolcengineAIProvider({
          accessKey: env.VOLCENGINE_ACCESS_KEY,
          secretKey: env.VOLCENGINE_SECRET_KEY,
          endpoint: env.VOLCENGINE_ENDPOINT,
          region: env.VOLCENGINE_REGION
        }),
        fallbackReason: null
      };
    }

    return {
      configuredProvider: env.AI_PROVIDER,
      activeProvider: new MockAIProvider(),
      fallbackReason: 'VOLCENGINE_ACCESS_KEY or VOLCENGINE_SECRET_KEY is missing'
    };
  }

  return {
    configuredProvider: env.AI_PROVIDER,
    activeProvider: new MockAIProvider(),
    fallbackReason: null
  };
}
