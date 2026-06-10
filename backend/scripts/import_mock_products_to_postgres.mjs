import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const dataPath = process.env.MOCK_PRODUCTS_PATH ?? join(process.cwd(), '..', 'data', 'mock_products.json');
const products = JSON.parse(readFileSync(dataPath, 'utf8'));
const pool = new Pool({ connectionString: databaseUrl });

try {
  await pool.query('BEGIN');

  for (const product of products) {
    await pool.query(
      `
      INSERT INTO products (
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
        attributes,
        searchable_text,
        search_vector,
        updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
        $21, to_tsvector('simple', $21), now()
      )
      ON CONFLICT (id) DO UPDATE SET
        platform = EXCLUDED.platform,
        title = EXCLUDED.title,
        category = EXCLUDED.category,
        brand = EXCLUDED.brand,
        model = EXCLUDED.model,
        price = EXCLUDED.price,
        original_price = EXCLUDED.original_price,
        color = EXCLUDED.color,
        size = EXCLUDED.size,
        image_url = EXCLUDED.image_url,
        product_url = EXCLUDED.product_url,
        sales = EXCLUDED.sales,
        rating = EXCLUDED.rating,
        review_count = EXCLUDED.review_count,
        store_name = EXCLUDED.store_name,
        store_type = EXCLUDED.store_type,
        store_rating = EXCLUDED.store_rating,
        tags = EXCLUDED.tags,
        attributes = EXCLUDED.attributes,
        searchable_text = EXCLUDED.searchable_text,
        search_vector = EXCLUDED.search_vector,
        updated_at = now()
      `,
      [
        product.id,
        product.platform,
        product.title,
        product.category,
        product.brand,
        product.model,
        product.price,
        product.original_price,
        product.color,
        product.size,
        product.image_url,
        product.product_url || buildDemoProductUrl(product),
        product.sales,
        product.rating,
        product.review_count,
        product.store.name,
        product.store.type,
        product.store.rating,
        product.tags,
        product.attributes,
        buildSearchableText(product)
      ]
    );
  }

  await pool.query('COMMIT');
  console.log(`Imported ${products.length} products into PostgreSQL`);
} catch (error) {
  await pool.query('ROLLBACK');
  console.error(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}

function buildSearchableText(product) {
  return [
    product.title,
    product.category,
    product.brand,
    product.model,
    product.color,
    ...Object.values(product.attributes ?? {})
  ]
    .filter(Boolean)
    .join(' ')
    .trim()
    .toLowerCase();
}

function buildDemoProductUrl(product) {
  return `https://demo.snap2price.example/${encodeURIComponent(product.platform ?? 'mock')}/products/${encodeURIComponent(product.id)}`;
}
