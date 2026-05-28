import type { RequestHandler } from 'express';

import { createRuntimeProvider } from '../ai/providers/runtime.js';
import { createDataSourceFactory } from '../data/sources/factory.js';
import { parseFilterRequestSchema } from '../schemas/request.js';
import { parseFilterQueryWithProvider } from '../services/filter.service.js';
import { buildProductStats } from '../services/productStats.service.js';
import { searchProductsWithScoring } from '../services/search.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const dataSource = createDataSourceFactory().get('mock');

export const parseFilter: RequestHandler = async (req, res, next) => {
  try {
    const body = parseFilterRequestSchema.parse(req.body);
    const parsed = await parseFilterQueryWithProvider(
      body.query,
      createRuntimeProvider(body.runtime?.text)
    );
    const { runtime: _baseRuntime, ...baseSearchParams } = body.base ?? {};
    const searchResult = await searchProductsWithScoring(dataSource, {
      ...baseSearchParams,
      ...parsed.searchParams,
      limit: body.base?.limit ?? 50
    });

    sendSuccess(res, {
      conditions: parsed.conditions,
      products: searchResult.products,
      stats: buildProductStats(searchResult.products),
      search: searchResult.meta,
      message: `为您筛选出 ${searchResult.products.length} 个商品`,
      totalCount: searchResult.products.length
    });
  } catch (error) {
    next(error);
  }
};
