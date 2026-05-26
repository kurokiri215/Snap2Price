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
      dataSources: ['mock'],
      aiModes: ['mock', 'llm'],
      visionAndTextConfiguredSeparately: true
    },
    timestamp: new Date().toISOString()
  });
});
