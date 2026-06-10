import { randomUUID } from 'node:crypto';

import { RedisRespClient } from '../infrastructure/redisRespClient.js';

export type RateLimitState = {
  count: number;
  resetAt: number;
};

export interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<RateLimitState>;
}

export interface ConcurrencyStore {
  acquire(key: string, maxConcurrent: number, ttlMs: number): Promise<string | null>;
  release(key: string, token: string): Promise<void>;
}

type MemoryRateBucket = {
  count: number;
  resetAt: number;
};

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, MemoryRateBucket>();

  async increment(key: string, windowMs: number): Promise<RateLimitState> {
    const now = Date.now();
    const bucket = this.getBucket(key, now, windowMs);
    bucket.count += 1;
    return { count: bucket.count, resetAt: bucket.resetAt };
  }

  private getBucket(key: string, now: number, windowMs: number): MemoryRateBucket {
    const existing = this.buckets.get(key);
    if (existing && existing.resetAt > now) {
      return existing;
    }

    const bucket = { count: 0, resetAt: now + windowMs };
    this.buckets.set(key, bucket);
    this.cleanup(now);
    return bucket;
  }

  private cleanup(now: number) {
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}

export class MemoryConcurrencyStore implements ConcurrencyStore {
  private readonly activeTokens = new Map<string, Set<string>>();

  async acquire(key: string, maxConcurrent: number): Promise<string | null> {
    const tokens = this.activeTokens.get(key) ?? new Set<string>();
    if (tokens.size >= maxConcurrent) {
      return null;
    }

    const token = randomUUID();
    tokens.add(token);
    this.activeTokens.set(key, tokens);
    return token;
  }

  async release(key: string, token: string): Promise<void> {
    const tokens = this.activeTokens.get(key);
    if (!tokens) return;

    tokens.delete(token);
    if (tokens.size === 0) {
      this.activeTokens.delete(key);
    }
  }
}

export class RedisRateLimitStore implements RateLimitStore {
  constructor(private readonly client: RedisRespClient, private readonly keyPrefix: string) {}

  async increment(key: string, windowMs: number): Promise<RateLimitState> {
    const redisKey = `${this.keyPrefix}:rate:${key}`;
    const count = Number(await this.client.command('INCR', redisKey));
    if (count === 1) {
      await this.client.command('PEXPIRE', redisKey, windowMs);
    }

    const ttl = Number(await this.client.command('PTTL', redisKey));
    return {
      count,
      resetAt: Date.now() + Math.max(ttl, 0)
    };
  }
}

export class RedisConcurrencyStore implements ConcurrencyStore {
  constructor(private readonly client: RedisRespClient, private readonly keyPrefix: string) {}

  async acquire(key: string, maxConcurrent: number, ttlMs: number): Promise<string | null> {
    const redisKey = `${this.keyPrefix}:concurrency:${key}`;
    const active = Number(await this.client.command('INCR', redisKey));
    if (active === 1) {
      await this.client.command('PEXPIRE', redisKey, ttlMs);
    }

    if (active > maxConcurrent) {
      await this.client.command('DECR', redisKey);
      return null;
    }

    return randomUUID();
  }

  async release(key: string): Promise<void> {
    const redisKey = `${this.keyPrefix}:concurrency:${key}`;
    const active = Number(await this.client.command('DECR', redisKey));
    if (active <= 0) {
      await this.client.command('DEL', redisKey);
    }
  }
}
