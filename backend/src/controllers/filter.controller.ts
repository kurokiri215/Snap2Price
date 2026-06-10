import type { RequestHandler } from 'express';

import { createRuntimeProvider } from '../ai/providers/runtime.js';
import { getDataSource } from '../data/sources/factory.js';
import { parseFilterRequestSchema } from '../schemas/request.js';
import { parseFilterQueryWithProvider } from '../services/filter.service.js';
import { buildProductStats } from '../services/productStats.service.js';
import { productsWithMatchDetails, searchProductsWithScoring } from '../services/search.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const parseFilter: RequestHandler = async (req, res, next) => {
  try {
    const body = parseFilterRequestSchema.parse(req.body);
    const parsed = await parseFilterQueryWithProvider(
      body.query,
      createRuntimeProvider(body.runtime?.text)
    );
    const { runtime: _baseRuntime, ...baseSearchParams } = body.base ?? {};
    const dataSource = getDataSource(body.runtime?.dataSource);
    const searchResult = await searchProductsWithScoring(dataSource, {
      ...baseSearchParams,
      ...parsed.searchParams,
      limit: body.base?.limit ?? 50
    });

    sendSuccess(res, {
      conditions: parsed.conditions,
      products: productsWithMatchDetails(searchResult),
      stats: buildProductStats(searchResult.products),
      search: searchResult.meta,
      message: `为您筛选出 ${searchResult.products.length} 个商品`,
      totalCount: searchResult.products.length
    });
  } catch (error) {
    next(error);
  }
};
