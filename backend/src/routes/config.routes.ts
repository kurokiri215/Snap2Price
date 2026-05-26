import { Router } from 'express';

import { sendSuccess } from '../utils/apiResponse.js';

export const configRouter = Router();

configRouter.get('/config/options', (_req, res) => {
  sendSuccess(res, {
    dataSources: [{ id: 'mock', label: 'Mock' }],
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
