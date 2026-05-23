import type { RequestHandler } from 'express';

import { createDataSourceFactory } from '../data/sources/factory.js';
import { searchRequestSchema } from '../schemas/request.js';
import { generateSuggestions } from '../services/suggestion.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const dataSource = createDataSourceFactory().get('mock');

export const generateSuggestionCards: RequestHandler = async (req, res, next) => {
  try {
    const body = searchRequestSchema.partial().parse(req.body ?? {});
    const products = await dataSource.search({
      ...body,
      limit: body.limit ?? 50
    });

    sendSuccess(res, {
      suggestions: generateSuggestions(products)
    });
  } catch (error) {
    next(error);
  }
};

