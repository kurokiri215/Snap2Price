import type { RequestHandler } from 'express';

import { sendError } from '../utils/apiResponse.js';

export const notFoundHandler: RequestHandler = (req, res) => {
  sendError(
    res,
    {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`
    },
    404
  );
};

