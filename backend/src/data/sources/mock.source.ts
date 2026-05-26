import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { productSchema, type Product } from '../../schemas/product.js';
import type { DataSource, SearchParams } from './interface.js';

const defaultDataPath = join(process.cwd(), '..', 'data', 'mock_products.json');

export class MockDataSource implements DataSource {
  readonly name = 'mock';
  private readonly products: Product[];

  constructor(dataPath = defaultDataPath) {
    const rawProducts = JSON.parse(readFileSync(dataPath, 'utf8')) as unknown[];
    this.products = rawProducts.map((product) => productSchema.parse(product));
  }

  async search(params: SearchParams): Promise<Product[]> {
    const keywords = expandKeywords(params.keywords ?? []);
    let results = [...this.products];

    if (keywords.length > 0) {
      results = results.filter((product) => {
        const haystack = buildSearchText(product);

        return keywords.some((keyword) => matchesKeyword(haystack, keyword));
      });
    }

    if (params.category) {
      results = results.filter((product) => product.category === params.category);
    }

    if (params.brand) {
      results = results.filter((product) => product.brand === params.brand);
    }

    if (params.model) {
      results = results.filter((product) => product.model?.includes(params.model ?? '') ?? false);
    }

    if (params.color) {
      results = results.filter((product) => product.color === params.color);
    }

    if (params.priceMin !== undefined) {
      results = results.filter((product) => product.price >= params.priceMin!);
    }

    if (params.priceMax !== undefined) {
      results = results.filter((product) => product.price <= params.priceMax!);
    }

    if (params.ratingMin !== undefined) {
      results = results.filter((product) => product.rating >= params.ratingMin!);
    }

    if (params.salesMin !== undefined) {
      results = results.filter((product) => product.sales >= params.salesMin!);
    }

    if (params.storeType) {
      results = results.filter((product) => product.store.type === params.storeType);
    }

    return results.slice(0, params.limit ?? 50);
  }

  async getProductById(id: string): Promise<Product | null> {
    return this.products.find((product) => product.id === id) ?? null;
  }
}

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function buildSearchText(product: Product): string {
  return normalize(
    [
      product.title,
      product.category,
      product.brand,
      product.model,
      product.color,
      ...product.tags,
      ...Object.values(product.attributes)
    ]
      .filter(Boolean)
      .join(' ')
  );
}

const keywordSynonyms: Record<string, string[]> = {
  手机: ['智能手机', '电话', '移动电话', 'iphone', '安卓机'],
  电脑: ['笔记本', '笔记本电脑', 'laptop', '计算机'],
  鞋服: ['鞋', '鞋子', '运动鞋', '板鞋', '跑鞋', '服饰'],
  耳机: ['蓝牙耳机', '无线耳机', 'headphone', 'earbuds'],
  相机: ['摄影', '摄像机', '单反', '微单'],
  护肤: ['护肤品', '面霜', '精华', '化妆品'],
  Apple: ['苹果', 'iphone', 'ipad', 'macbook'],
  华为: ['huawei'],
  小米: ['xiaomi', 'redmi', '红米'],
  联想: ['lenovo'],
  黑色: ['黑', '雅黑'],
  白色: ['白', '象牙白'],
  蓝色: ['蓝'],
  绿色: ['绿'],
  红色: ['红']
};

function expandKeywords(values: string[]): string[] {
  const expanded = values.flatMap((value) => {
    const normalized = normalize(value);
    if (!normalized) return [];

    const directSynonyms = keywordSynonyms[value] ?? keywordSynonyms[normalized] ?? [];
    const reverseSynonyms = Object.entries(keywordSynonyms)
      .filter(([canonical, synonyms]) => {
        const normalizedSynonyms = synonyms.map(normalize);
        return normalize(canonical) === normalized || normalizedSynonyms.includes(normalized);
      })
      .flatMap(([canonical, synonyms]) => [canonical, ...synonyms]);

    return [value, normalized, ...directSynonyms, ...reverseSynonyms].map(normalize);
  });

  return [...new Set(expanded.filter(Boolean))];
}

function matchesKeyword(haystack: string, keyword: string): boolean {
  if (!keyword) return false;
  if (haystack.includes(keyword) || keyword.includes(haystack)) return true;

  const similarityThreshold = keyword.length <= 3 ? 0.8 : 0.62;
  return tokenSimilarity(haystack, keyword) >= similarityThreshold;
}

function tokenSimilarity(left: string, right: string): number {
  const leftTokens = charBigrams(left);
  const rightTokens = charBigrams(right);
  if (leftTokens.size === 0 || rightTokens.size === 0) {
    return left === right ? 1 : 0;
  }

  const intersection = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const union = new Set([...leftTokens, ...rightTokens]).size;
  return intersection / union;
}

function charBigrams(value: string): Set<string> {
  if (value.length <= 1) return new Set(value ? [value] : []);

  const tokens = new Set<string>();
  for (let index = 0; index < value.length - 1; index += 1) {
    tokens.add(value.slice(index, index + 2));
  }
  return tokens;
}
