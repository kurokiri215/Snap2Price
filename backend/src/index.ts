import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createApp } from './server.js';

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      apiPrefix: env.API_PREFIX,
      aiProvider: env.AI_PROVIDER
    },
    'Backend server started'
  );
});

