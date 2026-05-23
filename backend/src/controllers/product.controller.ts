import type { RequestHandler } from 'express';

import { createDataSourceFactory } from '../data/sources/factory.js';
import { recognizeRequestSchema, searchRequestSchema } from '../schemas/request.js';
import { RecognitionService } from '../services/recognition.service.js';
import { buildProductStats } from '../services/productStats.service.js';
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

