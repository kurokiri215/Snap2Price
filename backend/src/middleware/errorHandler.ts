import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

import { AppError } from '../errors/appError.js';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../config/logger.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    sendError(res, { code: error.code, message: error.message }, error.statusCode);
    return;
  }

  if (error instanceof ZodError) {
    const details = error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ');
    sendError(
      res,
      {
        code: 'VALIDATION_ERROR',
        message: details ? `Invalid request parameters: ${details}` : 'Invalid request parameters'
      },
      400
    );
    return;
  }

  logger.error({ err: error }, 'Unhandled backend error');
  sendError(
    res,
    {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error'
    },
    500
  );
};
