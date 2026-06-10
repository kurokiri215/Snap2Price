import { Router } from 'express';

import { aiProviderSelection } from '../ai/providers/index.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  sendSuccess(res, {
    status: 'ok',
    service: 'ai-byte-class-backend',
    environment: env.NODE_ENV,
    aiProvider: env.AI_PROVIDER,
    activeAIProvider: aiProviderSelection.activeProvider.name,
    aiProviderFallbackReason: aiProviderSelection.fallbackReason,
    runtimeConfig: {
      dataSources: env.DATABASE_URL ? ['mock', 'postgres'] : ['mock'],
      activeDataSource: env.DATA_SOURCE,
      aiModes: ['mock', 'llm'],
      visionAndTextConfiguredSeparately: true
    },
    requestProtection: {
      store: env.REQUEST_GUARD_STORE,
      recognitionLimitPerWindow: env.RATE_LIMIT_RECOGNITION_PER_WINDOW,
      defaultLimitPerWindow: env.RATE_LIMIT_DEFAULT_PER_WINDOW,
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      maxConcurrentRequests: env.MAX_CONCURRENT_REQUESTS
    },
    timestamp: new Date().toISOString()
  });
});
