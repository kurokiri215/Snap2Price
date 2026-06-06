import { Router } from 'express';

import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const configRouter = Router();

configRouter.get('/config/options', (_req, res) => {
  sendSuccess(res, {
    dataSources: [
      { id: 'mock', label: 'Mock' },
      ...(env.DATABASE_URL ? [{ id: 'postgres', label: 'PostgreSQL' }] : [])
    ],
    aiModes: [
      { id: 'mock', label: 'Mock response' },
      { id: 'llm', label: 'OpenAI-compatible LLM' }
    ],
    capabilities: {
      vision: ['mock', 'llm'],
      text: ['mock', 'llm']
    }
  });
});
