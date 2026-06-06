import type { RequestHandler } from 'express';

import { getDataSource } from '../data/sources/factory.js';
import { createRuntimeProvider } from '../ai/providers/runtime.js';
import { suggestionRequestSchema } from '../schemas/request.js';
import { searchProductsWithScoring } from '../services/search.service.js';
import { generateSuggestionsWithProvider } from '../services/suggestion.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const generateSuggestionCards: RequestHandler = async (req, res, next) => {
  try {
    const body = suggestionRequestSchema.parse(req.body ?? {});
    const { runtime, products: providedProducts, ...searchParams } = body;
    const dataSource = getDataSource(runtime?.dataSource);
    const products =
      providedProducts ??
      (
        await searchProductsWithScoring(dataSource, {
          ...searchParams,
          limit: searchParams.limit ?? 50
        })
      ).products;

    sendSuccess(res, {
      suggestions: await generateSuggestionsWithProvider(
        products,
        createRuntimeProvider(runtime?.text)
      )
    });
  } catch (error) {
    next(error);
  }
};
