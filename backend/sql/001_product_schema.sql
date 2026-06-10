CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY,
  platform TEXT NOT NULL CHECK (platform IN ('taobao', 'jd', 'pdd')),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(12, 2) CHECK (original_price >= 0),
  color TEXT,
  size TEXT,
  image_url TEXT NOT NULL,
  product_url TEXT NOT NULL DEFAULT '',
  sales INTEGER NOT NULL DEFAULT 0 CHECK (sales >= 0),
  rating NUMERIC(3, 2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  store_name TEXT NOT NULL,
  store_type TEXT NOT NULL DEFAULT 'regular' CHECK (store_type IN ('official', 'flagship', 'regular')),
  store_rating NUMERIC(3, 2) NOT NULL DEFAULT 0 CHECK (store_rating >= 0 AND store_rating <= 5),
  tags TEXT[] NOT NULL DEFAULT '{}',
  attributes JSONB NOT NULL DEFAULT '{}',
  searchable_text TEXT NOT NULL DEFAULT '',
  search_vector TSVECTOR NOT NULL DEFAULT ''::tsvector,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector TSVECTOR NOT NULL DEFAULT ''::tsvector;
ALTER TABLE products ADD COLUMN IF NOT EXISTS product_url TEXT NOT NULL DEFAULT '';
UPDATE products
SET search_vector = to_tsvector('simple', searchable_text)
WHERE search_vector = ''::tsvector AND searchable_text <> '';

CREATE INDEX IF NOT EXISTS idx_products_category_brand ON products (category, brand);
CREATE INDEX IF NOT EXISTS idx_products_platform ON products (platform);
CREATE INDEX IF NOT EXISTS idx_products_price ON products (price);
CREATE INDEX IF NOT EXISTS idx_products_rating ON products (rating DESC);
CREATE INDEX IF NOT EXISTS idx_products_sales ON products (sales DESC);
CREATE INDEX IF NOT EXISTS idx_products_store_type ON products (store_type);
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON products USING gin (search_vector);
CREATE INDEX IF NOT EXISTS idx_products_searchable_trgm ON products USING gin (searchable_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_attributes_gin ON products USING gin (attributes);

CREATE TABLE IF NOT EXISTS recognition_sessions (
  id UUID PRIMARY KEY,
  user_id TEXT,
  image_url TEXT,
  image_hash TEXT,
  attributes JSONB NOT NULL DEFAULT '{}',
  products JSONB NOT NULL DEFAULT '[]',
  applied_filters JSONB,
  history JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recognition_sessions_created_at ON recognition_sessions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recognition_sessions_image_hash ON recognition_sessions (image_hash);
