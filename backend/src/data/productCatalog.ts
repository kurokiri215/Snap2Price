import type { Product } from '../schemas/product.js';
import type { SearchParams } from './sources/interface.js';

type ProductIndex = Map<string, Set<string>>;

export class ProductCatalog {
  private readonly productsById = new Map<string, Product>();
  private readonly indexes: Record<'category' | 'brand' | 'color' | 'storeType', ProductIndex> = {
    category: new Map(),
    brand: new Map(),
    color: new Map(),
    storeType: new Map()
  };

  constructor(products: Product[]) {
    for (const product of products) {
      this.productsById.set(product.id, product);
      this.addToIndex('category', product.category, product.id);
      this.addToIndex('brand', product.brand, product.id);
      this.addToIndex('color', product.color, product.id);
      this.addToIndex('storeType', product.store.type, product.id);
    }
  }

  getProductById(id: string): Product | null {
    return this.productsById.get(id) ?? null;
  }

  search(params: SearchParams): Product[] {
    const candidateIds = this.resolveCandidateIds(params);
    const keywords = expandKeywords(params.keywords ?? []);
    const results: Product[] = [];

    for (const id of candidateIds) {
      const product = this.productsById.get(id);
      if (!product) continue;
      if (!matchesParams(product, params, keywords)) continue;

      results.push(product);
      if (results.length >= (params.limit ?? 50)) {
        break;
      }
    }

    return results;
  }

  private resolveCandidateIds(params: SearchParams): Set<string> {
    const indexedSets = [
      this.getIndexedSet('category', params.category),
      this.getIndexedSet('brand', params.brand),
      this.getIndexedSet('color', params.color),
      this.getIndexedSet('storeType', params.storeType)
    ].filter((set): set is Set<string> => Boolean(set));

    if (indexedSets.length === 0) {
      return new Set(this.productsById.keys());
    }

    indexedSets.sort((left, right) => left.size - right.size);
    const [smallest, ...rest] = indexedSets;
    const candidateIds = new Set(smallest);

    for (const id of smallest) {
      if (!rest.every((set) => set.has(id))) {
        candidateIds.delete(id);
      }
    }

    return candidateIds;
  }

  private addToIndex(indexName: keyof ProductCatalog['indexes'], value: string | null | undefined, id: string) {
    const normalized = normalize(value);
    if (!normalized) return;

    const index = this.indexes[indexName];
    const bucket = index.get(normalized) ?? new Set<string>();
    bucket.add(id);
    index.set(normalized, bucket);
  }

  private getIndexedSet(indexName: keyof ProductCatalog['indexes'], value: string | null | undefined): Set<string> | null {
    const normalized = normalize(value);
    if (!normalized) return null;
    return this.indexes[indexName].get(normalized) ?? new Set<string>();
  }
}

function matchesParams(product: Product, params: SearchParams, keywords: string[]): boolean {
  if (params.category && normalize(product.category) !== normalize(params.category)) return false;
  if (params.brand && normalize(product.brand) !== normalize(params.brand)) return false;
  if (params.model && !normalize(product.model).includes(normalize(params.model))) return false;
  if (params.color && normalize(product.color) !== normalize(params.color)) return false;
  if (params.priceMin !== undefined && product.price < params.priceMin) return false;
  if (params.priceMax !== undefined && product.price > params.priceMax) return false;
  if (params.ratingMin !== undefined && product.rating < params.ratingMin) return false;
  if (params.salesMin !== undefined && product.sales < params.salesMin) return false;
  if (params.storeType && product.store.type !== params.storeType) return false;

  if (keywords.length > 0) {
    const haystack = buildSearchText(product);
    return keywords.some((keyword) => matchesKeyword(haystack, keyword));
  }

  return true;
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

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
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
