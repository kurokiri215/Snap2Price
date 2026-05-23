import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/server.js';

describe('POST /api/v1/suggestion/generate', () => {
  it('returns executable suggestion cards', async () => {
    const response = await request(createApp())
      .post('/api/v1/suggestion/generate')
      .send({ category: '手机', limit: 20 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(response.body.data.suggestions[0]).toMatchObject({
      action: 'sort',
      priority: 5
    });
  });
});

