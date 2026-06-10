import pino from 'pino';

import { env } from './env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'VOLCENGINE_ACCESS_KEY',
      'VOLCENGINE_SECRET_KEY',
      'req.headers.authorization',
      'req.body.image'
    ],
    remove: true
  }
});

