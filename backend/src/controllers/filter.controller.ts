import type { RequestHandler } from 'express';

import { createDataSourceFactory } from '../data/sources/factory.js';
import { parseFilterRequestSchema } from '../schemas/request.js';
import { parseFilterQuery } from '../services/filter.service.js';
import { buildProductStats } from '../services/productStats.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const dataSource = createDataSourceFactory().get('mock');

export const parseFilter: RequestHandler = async (req, res, next) => {
  try {
    const body = parseFilterRequestSchema.parse(req.body);
    const parsed = parseFilterQuery(body.query);
    const products = await dataSource.search({
      ...(body.base ?? {}),
      ...parsed.searchParams,
      limit: body.base?.limit ?? 50
    });

    sendSuccess(res, {
      conditions: parsed.conditions,
      products,
      stats: buildProductStats(products),
      message: `为您筛选出 ${products.length} 个商品`,
      totalCount: products.length
    });
  } catch (error) {
    next(error);
  }
};

