import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('GET /api/v1/config/options', () => {
  it('returns local demo runtime options', async () => {
    const response = await request(createApp()).get('/api/v1/config/options').expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.dataSources).toEqual(
      expect.arrayContaining([{ id: 'mock', label: 'Mock' }])
    );
    expect(response.body.data).toMatchObject({
      capabilities: {
        vision: ['mock', 'llm'],
        text: ['mock', 'llm']
      }
    });
  });
});
