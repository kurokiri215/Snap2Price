import type { DataSource, SearchParams } from '../data/sources/interface.js';
import type { Product } from '../schemas/product.js';
import {
  applyCategoryLexiconGuard,
  CATEGORY_LEXICON_RULES,
  categoryIntentCompatibilityScore
} from './categoryLexicon.service.js';
import { expandSearchKeywords, normalizeKeyword } from './searchKeyword.service.js';

export interface ProductSearchOptions {
  softAttributes?: boolean;
  minResultsBeforeRelax?: number;
}

export interface ProductSearchMatch {
  product: Product;
  score: number;
  reasons: string[];
}

export interface ProductSearchResult {
  products: Product[];
  matches: ProductSearchMatch[];
  meta: {
    strategy: string;
    relaxed: boolean;
    relaxedFields: string[];
  };
}

export interface ProductWithMatchDetails extends Product {
  match: {
    score: number;
    reasons: string[];
  };
}

interface FieldTerm {
  field: keyof SearchableFields;
  value: string;
  weight: number;
  label: string;
}

interface SearchableFields {
  title: string;
  category: string;
  brand: string;
  model: string;
  color: string;
  description: string;
  attributes: string;
}

const FIELD_WEIGHTS: Record<keyof SearchableFields, number> = {
  title: 5,
  category: 4,
  brand: 4,
  model: 4,
  color: 2,
  description: 1,
  attributes: 1
};

const FIELD_LABELS: Record<keyof SearchableFields, string> = {
  title: '商品标题',
  category: '商品类目',
  brand: '品牌',
  model: '型号',
  color: '颜色',
  description: '商品描述',
  attributes: '商品属性'
};

const HARD_FILTER_FIELDS = ['category', 'brand', 'model', 'color'] as const;

const BRAND_KEYWORD_RULES: Array<{ brand: string; terms: string[] }> = [
  { brand: 'Apple', terms: ['apple', '苹果'] },
  { brand: '华为', terms: ['huawei', '华为'] },
  { brand: '小米', terms: ['xiaomi', 'redmi', '小米', '红米'] },
  { brand: '联想', terms: ['lenovo', '联想'] }
];

export async function searchProductsWithScoring(
  dataSource: DataSource,
  params: SearchParams,
  options: ProductSearchOptions = {}
): Promise<ProductSearchResult> {
  const effectiveParams = applyKeywordIntentFilters(params);
  const limit = effectiveParams.limit ?? 50;
  const candidates = await dataSource.search(buildCandidateParams(effectiveParams));
  const hardParams = options.softAttributes ? stripAttributeFilters(effectiveParams) : effectiveParams;
  const hardFiltered = applyCategoryLexiconGuard(applyHardFilters(candidates, hardParams), effectiveParams);
  const scored = scoreProducts(hardFiltered, effectiveParams);
  const minResults = options.minResultsBeforeRelax ?? Math.min(limit, 8);

  if (scored.length >= minResults || !hasRelaxableFilters(effectiveParams)) {
    return buildResult(scored, limit, 'full-query', false, []);
  }

  const relaxedAttempts = buildRelaxedAttempts(effectiveParams, options.softAttributes ?? false);
  for (const attempt of relaxedAttempts) {
    const attemptHardParams = options.softAttributes ? stripAttributeFilters(attempt.params) : attempt.params;
    const attemptCandidates = applyCategoryLexiconGuard(
      applyHardFilters(candidates, attemptHardParams),
      attempt.params
    );
    const attemptScored = scoreProducts(attemptCandidates, attempt.params);

    if (attemptScored.length > scored.length || attemptScored.length >= minResults) {
      return buildResult(attemptScored, limit, attempt.strategy, true, attempt.relaxedFields);
    }
  }

  return buildResult(scored, limit, 'full-query', false, []);
}

function applyKeywordIntentFilters(params: SearchParams): SearchParams {
  const inferredCategory = params.category ? null : inferPrimaryCategory(params);
  const inferredBrand = params.brand ? null : inferBrand(params);

  if (!inferredCategory && !inferredBrand) return params;

  return {
    ...params,
    category: params.category ?? inferredCategory ?? undefined,
    brand: params.brand ?? inferredBrand ?? undefined
  };
}

function inferPrimaryCategory(params: SearchParams): string | null {
  const terms = buildRawIntentTerms(params);
  if (terms.length === 0) return null;

  const matchedRules = CATEGORY_LEXICON_RULES.filter((rule) => {
    const wantsPrimary = terms.some((term) =>
      term === normalizeKeyword(rule.primaryCategory) ||
      rule.primaryTerms.some((primaryTerm) => term.includes(normalizeKeyword(primaryTerm)))
    );
    const wantsSecondary = terms.some((term) =>
      rule.secondaryCategories.some((category) => term === normalizeKeyword(category)) ||
      rule.secondaryTerms.some((secondaryTerm) => term.includes(normalizeKeyword(secondaryTerm)))
    );

    return wantsPrimary && !wantsSecondary;
  });

  return matchedRules.length === 1 ? matchedRules[0].primaryCategory : null;
}

function inferBrand(params: SearchParams): string | null {
  if (hasSecondaryCategoryIntent(params)) return null;

  const terms = buildRawIntentTerms(params);
  const matchedBrands = BRAND_KEYWORD_RULES
    .filter((rule) => rule.terms.some((brandTerm) => terms.includes(normalizeKeyword(brandTerm))))
    .map((rule) => rule.brand);
  const uniqueBrands = [...new Set(matchedBrands)];

  return uniqueBrands.length === 1 ? uniqueBrands[0] : null;
}

function hasSecondaryCategoryIntent(params: SearchParams): boolean {
  const terms = buildRawIntentTerms(params);

  return CATEGORY_LEXICON_RULES.some((rule) =>
    terms.some((term) =>
      rule.secondaryCategories.some((category) => term === normalizeKeyword(category)) ||
      rule.secondaryTerms.some((secondaryTerm) => term.includes(normalizeKeyword(secondaryTerm)))
    )
  );
}

function buildRawIntentTerms(params: SearchParams): string[] {
  const rawValues = [
    params.category,
    params.brand,
    params.model,
    ...(params.keywords ?? [])
  ].filter((value): value is string => Boolean(value));

  return [
    ...rawValues.map(normalizeKeyword),
    ...rawValues.flatMap((value) => value.split(/\s+/).map(normalizeKeyword))
  ]
    .map(normalizeKeyword)
    .filter(Boolean);
}

export function productsWithMatchDetails(
  result: ProductSearchResult
): ProductWithMatchDetails[] {
  return result.matches.map((match) => ({
    ...match.product,
    match: {
      score: Number(match.score.toFixed(2)),
      reasons: match.reasons.slice(0, 4)
    }
  }));
}

function buildCandidateParams(params: SearchParams): SearchParams {
  return {
    keywords: params.keywords,
    priceMin: params.priceMin,
    priceMax: params.priceMax,
    ratingMin: params.ratingMin,
    salesMin: params.salesMin,
    storeType: params.storeType,
    limit: 5000
  };
}

function buildResult(
  matches: ProductSearchMatch[],
  limit: number,
  strategy: string,
  relaxed: boolean,
  relaxedFields: string[]
): ProductSearchResult {
  const limitedMatches = matches
    .sort((left, right) => right.score - left.score || right.product.rating - left.product.rating || right.product.sales - left.product.sales)
    .slice(0, limit);

  return {
    products: limitedMatches.map((match) => match.product),
    matches: limitedMatches,
    meta: {
      strategy,
      relaxed,
      relaxedFields
    }
  };
}

function scoreProducts(products: Product[], params: SearchParams): ProductSearchMatch[] {
  const terms = buildQueryTerms(params);

  if (terms.length === 0) {
    return products.map((product) => ({
      product,
      score: businessScore(product),
      reasons: ['当前没有关键词约束，优先参考评分、销量和店铺类型排序']
    }));
  }

  return products
    .map((product) => scoreProduct(product, terms))
    .filter((match) => match.score > 0);
}

function scoreProduct(product: Product, terms: FieldTerm[]): ProductSearchMatch {
  const fields = buildSearchableFields(product);
  const reasons: string[] = [];
  let score = 0;

  for (const term of terms) {
    const fieldValue = fields[term.field];
    const matchScore = fieldMatchScore(fieldValue, term.value);
    if (matchScore <= 0) continue;

    const weightedScore = term.weight * matchScore;
    score += weightedScore;
    reasons.push(`${term.label}匹配${FIELD_LABELS[term.field]}`);
  }

  const finalScore =
    score > 0
      ? score + businessScore(product) + intentCompatibilityScore(product, terms)
      : 0;

  return {
    product,
    score: finalScore,
    reasons
  };
}

function intentCompatibilityScore(product: Product, terms: FieldTerm[]): number {
  return categoryIntentCompatibilityScore(product, terms.map((term) => term.value));
}

function buildQueryTerms(params: SearchParams): FieldTerm[] {
  const terms: FieldTerm[] = [];

  addFieldTerm(terms, 'category', params.category, '类目');
  addFieldTerm(terms, 'brand', params.brand, '品牌');
  addFieldTerm(terms, 'model', params.model, '型号');
  addFieldTerm(terms, 'color', params.color, '颜色');

  for (const keyword of expandSearchKeywords(params.keywords ?? [])) {
    addFieldTerm(terms, 'title', keyword, '关键词');
    addFieldTerm(terms, 'category', keyword, '关键词', FIELD_WEIGHTS.category + 3);
    addFieldTerm(terms, 'brand', keyword, '关键词');
    addFieldTerm(terms, 'model', keyword, '关键词');
    addFieldTerm(terms, 'description', keyword, '关键词');
    addFieldTerm(terms, 'attributes', keyword, '关键词');
  }

  return terms;
}

function addFieldTerm(
  terms: FieldTerm[],
  field: keyof SearchableFields,
  value: string | null | undefined,
  label: string,
  weight = FIELD_WEIGHTS[field]
): void {
  const normalized = normalize(value);
  if (!normalized) return;

  terms.push({
    field,
    value: normalized,
    weight,
    label
  });
}

function buildSearchableFields(product: Product): SearchableFields {
  return {
    title: normalize(product.title),
    category: normalize(product.category),
    brand: normalize(product.brand),
    model: normalize(product.model),
    color: normalize(product.color),
    description: normalize(`${product.title} ${product.store.name}`),
    attributes: normalize(Object.values(product.attributes).join(' '))
  };
}

function applyHardFilters(products: Product[], params: SearchParams): Product[] {
  return products.filter((product) => {
    if (params.category && normalize(product.category) !== normalize(params.category)) return false;
    if (params.brand && normalize(product.brand) !== normalize(params.brand)) return false;
    if (params.model && !normalize(product.model).includes(normalize(params.model))) return false;
    if (params.color && normalize(product.color) !== normalize(params.color)) return false;
    if (params.priceMin !== undefined && product.price < params.priceMin) return false;
    if (params.priceMax !== undefined && product.price > params.priceMax) return false;
    if (params.ratingMin !== undefined && product.rating < params.ratingMin) return false;
    if (params.salesMin !== undefined && product.sales < params.salesMin) return false;
    if (params.storeType && product.store.type !== params.storeType) return false;

    return true;
  });
}

function stripAttributeFilters(params: SearchParams): SearchParams {
  const { category: _category, brand: _brand, model: _model, color: _color, ...rest } = params;
  return rest;
}

function buildRelaxedAttempts(
  params: SearchParams,
  softAttributes: boolean
): Array<{ strategy: string; params: SearchParams; relaxedFields: string[] }> {
  const baseHardFilters: SearchParams = {
    priceMin: params.priceMin,
    priceMax: params.priceMax,
    ratingMin: params.ratingMin,
    salesMin: params.salesMin,
    storeType: params.storeType,
    limit: params.limit
  };

  const attempts = [
    {
      strategy: 'brand-category',
      params: { ...baseHardFilters, brand: params.brand, category: params.category },
      relaxedFields: ['model', 'color']
    },
    {
      strategy: 'category-keywords',
      params: { ...baseHardFilters, category: params.category, keywords: params.keywords },
      relaxedFields: ['brand', 'model', 'color']
    },
    {
      strategy: 'keywords-only',
      params: { ...baseHardFilters, keywords: params.keywords },
      relaxedFields: ['category', 'brand', 'model', 'color']
    },
    {
      strategy: 'category-only',
      params: { ...baseHardFilters, category: params.category },
      relaxedFields: ['brand', 'model', 'color', 'keywords']
    }
  ].filter((attempt) => hasQueryTerms(attempt.params));

  if (softAttributes) return attempts;
  return attempts.filter((attempt) => HARD_FILTER_FIELDS.every((field) => params[field] === attempt.params[field] || attempt.relaxedFields.includes(field)));
}

function hasRelaxableFilters(params: SearchParams): boolean {
  return Boolean(params.keywords?.length || params.category || params.brand || params.model || params.color);
}

function hasQueryTerms(params: SearchParams): boolean {
  return Boolean(params.keywords?.length || params.category || params.brand || params.model || params.color);
}

function fieldMatchScore(fieldValue: string, query: string): number {
  if (!fieldValue || !query) return 0;
  if (fieldValue === query) return 1;
  if (fieldValue.includes(query) || query.includes(fieldValue)) return 0.92;

  const similarity = tokenSimilarity(fieldValue, query);
  const threshold = query.length <= 3 ? 0.8 : 0.62;
  return similarity >= threshold ? similarity : 0;
}

function businessScore(product: Product): number {
  return product.rating * 0.12 + Math.log10(product.sales + 1) * 0.08 + (product.store.type === 'official' ? 0.15 : 0);
}

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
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
