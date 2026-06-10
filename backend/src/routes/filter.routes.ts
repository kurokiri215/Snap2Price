import { Router } from 'express';

import { parseFilter } from '../controllers/filter.controller.js';

export const filterRouter = Router();

filterRouter.post('/filter/parse', parseFilter);

