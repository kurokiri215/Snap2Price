import type { RequestHandler } from 'express';

import { createDataSourceFactory } from '../data/sources/factory.js';
import { productSchema } from '../schemas/product.js';
import { recognizeRequestSchema, searchRequestSchema, sortProductsRequestSchema } from '../schemas/request.js';
import { RecognitionService } from '../services/recognition.service.js';
import { buildProductStats } from '../services/productStats.service.js';
import { sortProducts as sortProductList } from '../services/sort.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const dataSource = createDataSourceFactory().get('mock');
const recognitionService = new RecognitionService(dataSource);

export const recognizeProduct: RequestHandler = async (req, res, next) => {
  try {
    const body = recognizeRequestSchema.parse(req.body);
    const result = await recognitionService.recognize(body.image, body.sessionId);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const searchProducts: RequestHandler = async (req, res, next) => {
  try {
    const body = searchRequestSchema.parse(req.body);
    const products = await dataSource.search(body);
    sendSuccess(res, {
      products,
      stats: buildProductStats(products)
    });
  } catch (error) {
    next(error);
  }
};

export const sortProducts: RequestHandler = async (req, res, next) => {
  try {
    const body = sortProductsRequestSchema.parse(req.body);
    const products = body.products
      ? body.products.map((product) => productSchema.parse(product))
      : await dataSource.search({
          category: body.category,
          brand: body.brand,
          color: body.color,
          limit: body.limit
        });
    const sortedProducts = sortProductList(products, body.sortBy, body.order);

    sendSuccess(res, {
      products: sortedProducts,
      stats: buildProductStats(sortedProducts)
    });
  } catch (error) {
    next(error);
  }
};
