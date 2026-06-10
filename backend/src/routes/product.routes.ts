import { Router } from 'express';

import { correctProduct, recognizeProduct, searchProducts, sortProducts } from '../controllers/product.controller.js';

export const productRouter = Router();

productRouter.post('/product/recognize', recognizeProduct);
productRouter.post('/product/search', searchProducts);
productRouter.post('/product/sort', sortProducts);
productRouter.post('/product/correct', correctProduct);
