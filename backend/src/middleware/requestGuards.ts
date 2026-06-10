import type { RequestHandler } from 'express';

import { env } from '../config/env.js';
import { RedisRespClient } from '../infrastructure/redisRespClient.js';
import { sendError } from '../utils/apiResponse.js';
import {
  type ConcurrencyStore,
  MemoryConcurrencyStore,
  MemoryRateLimitStore,
  RedisConcurrencyStore,
  RedisRateLimitStore,
  type RateLimitStore
} from './requestGuardStores.js';

type RequestGuardOptions = {
  windowMs?: number;
  recognitionLimit?: number;
  defaultLimit?: number;
  maxConcurrentRequests?: number;
  concurrencyTtlMs?: number;
  rateLimitStore?: RateLimitStore;
  concurrencyStore?: ConcurrencyStore;
};

const BYPASS_PATHS = new Set(['/health', '/config/options']);
const GLOBAL_CONCURRENCY_KEY = 'global';

export function createRequestGuards(options: RequestGuardOptions = {}): RequestHandler {
  const windowMs = options.windowMs ?? env.RATE_LIMIT_WINDOW_MS;
  const recognitionLimit = options.recognitionLimit ?? env.RATE_LIMIT_RECOGNITION_PER_WINDOW;
  const defaultLimit = options.defaultLimit ?? env.RATE_LIMIT_DEFAULT_PER_WINDOW;
  const maxConcurrentRequests = options.maxConcurrentRequests ?? env.MAX_CONCURRENT_REQUESTS;
  const concurrencyTtlMs = options.concurrencyTtlMs ?? env.CONCURRENCY_LOCK_TTL_MS;
  const { rateLimitStore, concurrencyStore } = createStores(options);

  return async (req, res, next) => {
    if (BYPASS_PATHS.has(req.path)) {
      next();
      return;
    }

    let concurrencyToken: string | null;
    try {
      concurrencyToken = await concurrencyStore.acquire(
        GLOBAL_CONCURRENCY_KEY,
        maxConcurrentRequests,
        concurrencyTtlMs
      );
    } catch (error) {
      next(error);
      return;
    }

    if (!concurrencyToken) {
      sendError(
        res,
        {
          code: 'SERVICE_BUSY',
          message: 'Server is busy, please try again later'
        },
        503
      );
      return;
    }

    const limit = req.path === '/product/recognize' ? recognitionLimit : defaultLimit;
    const key = `${req.ip}:${req.path}`;
    let rateState;
    try {
      rateState = await rateLimitStore.increment(key, windowMs);
    } catch (error) {
      await concurrencyStore.release(GLOBAL_CONCURRENCY_KEY, concurrencyToken);
      next(error);
      return;
    }

    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', Math.max(limit - rateState.count, 0));
    res.setHeader('X-RateLimit-Reset', Math.ceil(rateState.resetAt / 1000));

    if (rateState.count > limit) {
      await concurrencyStore.release(GLOBAL_CONCURRENCY_KEY, concurrencyToken);
      res.setHeader('Retry-After', Math.ceil((rateState.resetAt - Date.now()) / 1000));
      sendError(
        res,
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests, please try again later'
        },
        429
      );
      return;
    }

    let released = false;
    const releaseRequestSlot = async () => {
      if (released) {
        return;
      }
      released = true;
      await concurrencyStore.release(GLOBAL_CONCURRENCY_KEY, concurrencyToken);
    };
    res.once('finish', releaseRequestSlot);
    res.once('close', releaseRequestSlot);
    next();
  };
}

function createStores(options: RequestGuardOptions): {
  rateLimitStore: RateLimitStore;
  concurrencyStore: ConcurrencyStore;
} {
  if (options.rateLimitStore && options.concurrencyStore) {
    return {
      rateLimitStore: options.rateLimitStore,
      concurrencyStore: options.concurrencyStore
    };
  }

  if (env.REQUEST_GUARD_STORE === 'redis' && env.NODE_ENV !== 'test') {
    if (!env.REDIS_URL) {
      throw new Error('REDIS_URL is required when REQUEST_GUARD_STORE=redis');
    }

    const client = new RedisRespClient(env.REDIS_URL);
    return {
      rateLimitStore: options.rateLimitStore ?? new RedisRateLimitStore(client, env.REQUEST_GUARD_REDIS_PREFIX),
      concurrencyStore: options.concurrencyStore ?? new RedisConcurrencyStore(client, env.REQUEST_GUARD_REDIS_PREFIX)
    };
  }

  return {
    rateLimitStore: options.rateLimitStore ?? new MemoryRateLimitStore(),
    concurrencyStore: options.concurrencyStore ?? new MemoryConcurrencyStore()
  };
}
