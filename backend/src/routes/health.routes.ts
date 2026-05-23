import { Router } from 'express';

import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  sendSuccess(res, {
    status: 'ok',
    service: 'ai-byte-class-backend',
    environment: env.NODE_ENV,
    aiProvider: env.AI_PROVIDER,
    timestamp: new Date().toISOString()
  });
});

