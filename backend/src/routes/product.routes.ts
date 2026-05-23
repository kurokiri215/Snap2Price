import { Router } from 'express';

import { recognizeProduct, searchProducts } from '../controllers/product.controller.js';

export const productRouter = Router();

productRouter.post('/product/recognize', recognizeProduct);
productRouter.post('/product/search', searchProducts);

