import { Router } from 'express';

import { configRouter } from './config.routes.js';
import { filterRouter } from './filter.routes.js';
import { healthRouter } from './health.routes.js';
import { productRouter } from './product.routes.js';
import { suggestionRouter } from './suggestion.routes.js';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(configRouter);
apiRouter.use(productRouter);
apiRouter.use(filterRouter);
apiRouter.use(suggestionRouter);
