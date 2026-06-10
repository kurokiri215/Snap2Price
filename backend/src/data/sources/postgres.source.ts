import pg from 'pg';

import { productSchema, type Product } from '../../schemas/product.js';
import { expandSearchKeywords } from '../../services/searchKeyword.service.js';
import type { DataSource, SearchParams } from './interface.js';

const { Pool } = pg;

type ProductRow = {
  id: string;
  platform: Product['platform'];
  title: string;
  category: string;
  brand: string | null;
  model: string | null;
  price: string | number;
  original_price: string | number | null;
  color: string | null;
  size: string | null;
  image_url: string;
  product_url: string;
  sales: number;
  rating: string | number;
  review_count: number;
  store_name: string;
  store_type: Product['store']['type'];
  store_rating: string | number;
  tags: string[];
  attributes: Record<string, string>;
};

export class PostgresDataSource implements DataSource {
  readonly name = 'postgres';
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000
    });
  }

  async search(params: SearchParams): Promise<Product[]> {
    const { where, values, keywordParamIndex } = buildWhereClause(params);
    const limit = Math.min(params.limit ?? 50, 5000);
    values.push(limit);
    const rankExpression =
      keywordParamIndex === null
        ? '0::double precision'
        : `GREATEST(
            ts_rank_cd(search_vector, plainto_tsquery('simple', $${keywordParamIndex})),
            similarity(searchable_text, lower($${keywordParamIndex}))
          )`;

    const result = await this.pool.query<ProductRow>(
      `
      SELECT
        id,
        platform,
        title,
        category,
        brand,
        model,
        price,
        original_price,
        color,
        size,
        image_url,
        product_url,
        sales,
        rating,
        review_count,
        store_name,
        store_type,
        store_rating,
        tags,
        attributes
      FROM products
      ${where}
      ORDER BY ${rankExpression} DESC, rating DESC, sales DESC, price ASC
      LIMIT $${values.length}
      `,
      values
    );

    return result.rows.map(rowToProduct);
  }

  async getProductById(id: string): Promise<Product | null> {
    const result = await this.pool.query<ProductRow>(
      `
      SELECT
        id,
        platform,
        title,
        category,
        brand,
        model,
        price,
        original_price,
        color,
        size,
        image_url,
        product_url,
        sales,
        rating,
        review_count,
        store_name,
        store_type,
        store_rating,
        tags,
        attributes
      FROM products
      WHERE id = $1
      LIMIT 1
      `,
      [id]
    );

    return result.rows[0] ? rowToProduct(result.rows[0]) : null;
  }
}

function buildWhereClause(params: SearchParams): {
  where: string;
  values: Array<string | number>;
  keywordParamIndex: number | null;
} {
  const clauses: string[] = [];
  const values: Array<string | number> = [];
  let keywordParamIndex: number | null = null;

  addTextFilter(clauses, values, 'category', params.category);
  addTextFilter(clauses, values, 'brand', params.brand);
  addTextFilter(clauses, values, 'color', params.color);
  addTextFilter(clauses, values, 'store_type', params.storeType);

  if (params.model) {
    values.push(`%${normalizeLike(params.model)}%`);
    clauses.push(`lower(model) LIKE lower($${values.length})`);
  }

  if (params.priceMin !== undefined) {
    values.push(params.priceMin);
    clauses.push(`price >= $${values.length}`);
  }

  if (params.priceMax !== undefined) {
    values.push(params.priceMax);
    clauses.push(`price <= $${values.length}`);
  }

  if (params.ratingMin !== undefined) {
    values.push(params.ratingMin);
    clauses.push(`rating >= $${values.length}`);
  }

  if (params.salesMin !== undefined) {
    values.push(params.salesMin);
    clauses.push(`sales >= $${values.length}`);
  }

  const keywordTerms = buildKeywordTerms(params.keywords ?? []);
  const keywordText = keywordTerms.join(' ');
  if (keywordTerms.length > 0 && keywordText) {
    values.push(keywordText);
    keywordParamIndex = values.length;
    const termClauses = keywordTerms.slice(0, 32).map((term) => {
      values.push(`%${normalizeLike(term)}%`);
      return `searchable_text LIKE lower($${values.length})`;
    });

    clauses.push(`(
      search_vector @@ plainto_tsquery('simple', $${keywordParamIndex})
      OR searchable_text % lower($${keywordParamIndex})
      OR ${termClauses.join(' OR ')}
    )`);
  }

  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    values,
    keywordParamIndex
  };
}

function addTextFilter(
  clauses: string[],
  values: Array<string | number>,
  column: string,
  value: string | null | undefined
) {
  if (!value) return;

  values.push(value);
  clauses.push(`${column} = $${values.length}`);
}

function rowToProduct(row: ProductRow): Product {
  return productSchema.parse({
    id: row.id,
    platform: row.platform,
    title: row.title,
    category: row.category,
    brand: row.brand,
    model: row.model,
    price: Number(row.price),
    original_price: row.original_price === null ? null : Number(row.original_price),
    color: row.color,
    size: row.size,
    image_url: row.image_url,
    product_url: row.product_url,
    sales: row.sales,
    rating: Number(row.rating),
    review_count: row.review_count,
    store: {
      name: row.store_name,
      type: row.store_type,
      rating: Number(row.store_rating)
    },
    tags: row.tags,
    attributes: row.attributes
  });
}

function normalizeLike(value: string): string {
  return value.replace(/[%_]/g, '');
}

function normalizeSearchTerm(value: string): string {
  return value.trim().toLowerCase();
}

function buildKeywordTerms(values: string[]): string[] {
  const rawTerms = values.flatMap((value) => [
    normalizeSearchTerm(value),
    ...value.split(/\s+/).map(normalizeSearchTerm)
  ]);
  const expandedTerms = expandSearchKeywords(values);

  return [...new Set([...rawTerms, ...expandedTerms].filter(Boolean))];
}
