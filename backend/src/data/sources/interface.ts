import type { Product } from '../../schemas/product.js';

export interface SearchParams {
  keywords?: string[];
  category?: string;
  brand?: string;
  model?: string;
  color?: string;
  priceMin?: number;
  priceMax?: number;
  ratingMin?: number;
  salesMin?: number;
  storeType?: Product['store']['type'];
  limit?: number;
}

export interface DataSource {
  readonly name: string;
  search(params: SearchParams): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
}
