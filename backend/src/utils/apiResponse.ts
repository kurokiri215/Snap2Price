import type { Response } from 'express';

import type { ApiErrorBody, ApiSuccessResponse } from '../types/api.js';

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): Response<ApiSuccessResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    data
  });
}

export function sendError(res: Response, error: ApiErrorBody, statusCode = 500): Response {
  return res.status(statusCode).json({
    success: false,
    error
  });
}

