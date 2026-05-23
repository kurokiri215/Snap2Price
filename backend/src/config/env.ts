import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  API_PREFIX: z.string().default('/api/v1'),
  LOG_LEVEL: z.string().default('info'),
  AI_PROVIDER: z.enum(['mock', 'volcengine']).default('mock'),
  VOLCENGINE_ACCESS_KEY: z.string().optional().default(''),
  VOLCENGINE_SECRET_KEY: z.string().optional().default(''),
  VOLCENGINE_ENDPOINT: z.string().url().default('https://open.volcengineapi.com'),
  VOLCENGINE_REGION: z.string().default('cn-beijing'),
  DATABASE_URL: z.string().optional().default(''),
  REDIS_URL: z.string().optional().default('')
});

export const env = envSchema.parse(process.env);

