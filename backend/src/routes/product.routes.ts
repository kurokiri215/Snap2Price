import { Router } from 'express';

import { recognizeProduct, searchProducts, sortProducts } from '../controllers/product.controller.js';

export const productRouter = Router();

productRouter.post('/product/recognize', recognizeProduct);
productRouter.post('/product/search', searchProducts);
productRouter.post('/product/sort', sortProducts);
