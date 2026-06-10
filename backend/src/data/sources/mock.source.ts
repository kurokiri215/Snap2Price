import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ProductCatalog } from '../productCatalog.js';
import { productSchema, type Product } from '../../schemas/product.js';
import type { DataSource, SearchParams } from './interface.js';

const defaultDataPath = join(process.cwd(), '..', 'data', 'mock_products.json');

export class MockDataSource implements DataSource {
  readonly name = 'mock';
  private readonly catalog: ProductCatalog;

  constructor(dataPath = defaultDataPath) {
    const rawProducts = JSON.parse(readFileSync(dataPath, 'utf8')) as unknown[];
    const products = rawProducts.map((product) => productSchema.parse(product));
    this.catalog = new ProductCatalog(products);
  }

  async search(params: SearchParams): Promise<Product[]> {
    return this.catalog.search(params);
  }

  async getProductById(id: string): Promise<Product | null> {
    return this.catalog.getProductById(id);
  }
}
