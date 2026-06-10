import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createRequestGuards } from '../src/middleware/requestGuards.js';
import { MemoryConcurrencyStore, MemoryRateLimitStore } from '../src/middleware/requestGuardStores.js';
import { sendSuccess } from '../src/utils/apiResponse.js';

function createGuardedApp() {
  const app = express();
  app.use(
    createRequestGuards({
      windowMs: 60_000,
      recognitionLimit: 1,
      defaultLimit: 2,
      maxConcurrentRequests: 2,
      rateLimitStore: new MemoryRateLimitStore(),
      concurrencyStore: new MemoryConcurrencyStore()
    })
  );
  app.post('/product/search', (_req, res) => sendSuccess(res, { ok: true }));
  app.post('/product/recognize', (_req, res) => sendSuccess(res, { ok: true }));
  app.get('/health', (_req, res) => sendSuccess(res, { ok: true }));
  return app;
}

function createSlowGuardedApp() {
  const app = express();
  let releaseSlowRequests: (() => void) | undefined;
  let resolveSlowEntered: (() => void) | undefined;
  const slowBarrier = new Promise<void>((resolve) => {
    releaseSlowRequests = resolve;
  });
  const slowEntered = new Promise<void>((resolve) => {
    resolveSlowEntered = resolve;
  });

  app.use(
    createRequestGuards({
      windowMs: 60_000,
      recognitionLimit: 10,
      defaultLimit: 10,
      maxConcurrentRequests: 1,
      rateLimitStore: new MemoryRateLimitStore(),
      concurrencyStore: new MemoryConcurrencyStore()
    })
  );
  app.get('/slow', async (_req, res) => {
    resolveSlowEntered?.();
    await slowBarrier;
    sendSuccess(res, { ok: true });
  });

  return { app, releaseSlowRequests: releaseSlowRequests!, slowEntered };
}

describe('request guards', () => {
  it('rate limits normal API routes per path', async () => {
    const app = createGuardedApp();

    await request(app).post('/product/search').expect(200);
    await request(app).post('/product/search').expect(200);
    const response = await request(app).post('/product/search').expect(429);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED'
      }
    });
  });

  it('uses a stricter limit for recognition requests', async () => {
    const app = createGuardedApp();

    await request(app).post('/product/recognize').expect(200);
    await request(app).post('/product/recognize').expect(429);
  });

  it('does not rate limit health checks', async () => {
    const app = createGuardedApp();

    await request(app).get('/health').expect(200);
    await request(app).get('/health').expect(200);
    await request(app).get('/health').expect(200);
  });

  it('rejects requests when the concurrency guard is full', async () => {
    const { app, releaseSlowRequests, slowEntered } = createSlowGuardedApp();
    const slowRequest = request(app)
      .get('/slow')
      .expect(200)
      .then(() => undefined);

    await slowEntered;
    await request(app).get('/slow').expect(503);
    releaseSlowRequests();
    await slowRequest;
  });
});
