import { MockAIProvider } from './mock.provider.js';
import { LocalLLMProvider } from './llm.provider.js';
import type { AIProvider } from './types.js';
import type { AIRuntimeConfig } from '../../schemas/request.js';

export interface RuntimeProviderSelection {
  provider: AIProvider;
  requestedMode: AIRuntimeConfig['mode'];
  fallbackReason: string | null;
}

export function createRuntimeProviderSelection(config: AIRuntimeConfig | undefined): RuntimeProviderSelection {
  if (config?.mode === 'llm' && config.baseUrl && config.model) {
    return {
      provider: new LocalLLMProvider({
        apiFormat: config.apiFormat,
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
        model: config.model
      }),
      requestedMode: 'llm',
      fallbackReason: null
    };
  }

  return {
    provider: new MockAIProvider(),
    requestedMode: config?.mode ?? 'mock',
    fallbackReason:
      config?.mode === 'llm' ? 'LLM mode requires both baseUrl and model' : null
  };
}

export function createRuntimeProvider(config: AIRuntimeConfig | undefined): AIProvider {
  return createRuntimeProviderSelection(config).provider;
}
