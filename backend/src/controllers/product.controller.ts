import type { RequestHandler } from 'express';

import { getDataSource } from '../data/sources/factory.js';
import { createRuntimeProviderSelection } from '../ai/providers/runtime.js';
import { productSchema } from '../schemas/product.js';
import {
  correctProductRequestSchema,
  recognizeRequestSchema,
  searchRequestSchema,
  sortProductsRequestSchema
} from '../schemas/request.js';
import { correctProductAttributes } from '../services/correction.service.js';
import { RecognitionService } from '../services/recognition.service.js';
import { buildProductStats } from '../services/productStats.service.js';
import { productsWithMatchDetails, searchProductsWithScoring } from '../services/search.service.js';
import { sortProducts as sortProductList } from '../services/sort.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const recognizeProduct: RequestHandler = async (req, res, next) => {
  try {
    const body = recognizeRequestSchema.parse(req.body);
    const dataSource = getDataSource(body.runtime?.dataSource);
    const recognitionService = new RecognitionService(dataSource);
    const visionProvider = createRuntimeProviderSelection(body.runtime?.vision);
    const result = await recognitionService.recognize(
      body.image,
      body.sessionId,
      visionProvider.provider,
      visionProvider.requestedMode,
      visionProvider.fallbackReason
    );
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const searchProducts: RequestHandler = async (req, res, next) => {
  try {
    const body = searchRequestSchema.parse(req.body);
    const { runtime: _runtime, ...searchParams } = body;
    const dataSource = getDataSource(body.runtime?.dataSource);
    const searchResult = await searchProductsWithScoring(dataSource, searchParams);
    sendSuccess(res, {
      products: productsWithMatchDetails(searchResult),
      stats: buildProductStats(searchResult.products),
      search: searchResult.meta
    });
  } catch (error) {
    next(error);
  }
};

export const sortProducts: RequestHandler = async (req, res, next) => {
  try {
    const body = sortProductsRequestSchema.parse(req.body);
    const dataSource = getDataSource(body.runtime?.dataSource);
    const products = body.products
      ? body.products.map((product) => productSchema.parse(product))
      : (
          await searchProductsWithScoring(dataSource, {
            category: body.category,
            brand: body.brand,
            color: body.color,
            limit: body.limit
          })
        ).products;
    const sortedProducts = sortProductList(products, body.sortBy, body.order);

    sendSuccess(res, {
      products: sortedProducts,
      stats: buildProductStats(sortedProducts)
    });
  } catch (error) {
    next(error);
  }
};

export const correctProduct: RequestHandler = async (req, res, next) => {
  try {
    const body = correctProductRequestSchema.parse(req.body);
    const dataSource = getDataSource(body.runtime?.dataSource);
    const attributes = correctProductAttributes(body);
    const searchResult = await searchProductsWithScoring(
      dataSource,
      {
        keywords: attributes.keywords,
        category: attributes.category,
        brand: attributes.brand ?? undefined,
        model: attributes.model ?? undefined,
        color: attributes.color ?? undefined,
        limit: body.limit
      }
    );

    sendSuccess(res, {
      attributes,
      products: productsWithMatchDetails(searchResult),
      stats: buildProductStats(searchResult.products),
      search: searchResult.meta
    });
  } catch (error) {
    next(error);
  }
};
