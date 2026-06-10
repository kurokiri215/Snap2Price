import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('GET /api/v1/health', () => {
  it('returns backend health status', async () => {
    const response = await request(createApp()).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        status: 'ok',
        service: 'ai-byte-class-backend',
        aiProvider: 'mock',
        activeAIProvider: 'mock',
        runtimeConfig: {
          dataSources: expect.arrayContaining(['mock']),
          aiModes: ['mock', 'llm'],
          visionAndTextConfiguredSeparately: true
        }
      }
    });
  });
});
