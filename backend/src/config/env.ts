import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_PREFIX: z.string().default('/api/v1'),
  LOG_LEVEL: z.string().default('info'),
  DATA_SOURCE: z.enum(['mock', 'postgres']).default('mock'),
  AI_PROVIDER: z.enum(['mock', 'volcengine']).default('mock'),
  VOLCENGINE_ACCESS_KEY: z.string().optional().default(''),
  VOLCENGINE_SECRET_KEY: z.string().optional().default(''),
  VOLCENGINE_ENDPOINT: z.string().url().default('https://open.volcengineapi.com'),
  VOLCENGINE_REGION: z.string().default('cn-beijing'),
  DATABASE_URL: z.string().optional().default(''),
  REDIS_URL: z.string().optional().default(''),
  REQUEST_GUARD_STORE: z.enum(['memory', 'redis']).default('memory'),
  REQUEST_GUARD_REDIS_PREFIX: z.string().default('ai-byte-class'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_RECOGNITION_PER_WINDOW: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_DEFAULT_PER_WINDOW: z.coerce.number().int().positive().default(30),
  MAX_CONCURRENT_REQUESTS: z.coerce.number().int().positive().default(64),
  CONCURRENCY_LOCK_TTL_MS: z.coerce.number().int().positive().default(30_000)
});

export const env = envSchema.parse(process.env);
