import type { FilterConditions } from '../schemas/product.js';
import type { AIProvider } from '../ai/providers/types.js';

export interface ParsedFilter {
  conditions: FilterConditions;
  searchParams: {
    brand?: string;
    color?: string;
    priceMin?: number;
    priceMax?: number;
    ratingMin?: number;
    storeType?: 'official' | 'flagship' | 'regular';
  };
}

const knownBrands = ['Apple', '华为', '小米', '联想', 'Nike', 'Adidas', 'Sony', '兰蔻'];
const knownColors = ['黑色', '白色', '蓝色', '绿色', '红色', '灰色', '银色', '金色', '自然色', '象牙白'];

export function parseFilterQuery(query: string): ParsedFilter {
  const conditions: FilterConditions = {};
  const searchParams: ParsedFilter['searchParams'] = {};

  const maxPrice = matchNumber(query, /(\d+(?:\.\d+)?)\s*(?:元|块)?\s*(?:以内|以下|内|之内)/);
  if (maxPrice !== null) {
    conditions.price = { ...(conditions.price ?? {}), max: maxPrice };
    searchParams.priceMax = maxPrice;
  }

  const minPrice = matchNumber(query, /(\d+(?:\.\d+)?)\s*(?:元|块)?\s*(?:以上|起)/);
  if (minPrice !== null) {
    conditions.price = { ...(conditions.price ?? {}), min: minPrice };
    searchParams.priceMin = minPrice;
  }

  const range = query.match(/(\d+(?:\.\d+)?)\s*(?:-|到|至)\s*(\d+(?:\.\d+)?)/);
  if (range) {
    const min = Number(range[1]);
    const max = Number(range[2]);
    conditions.price = { min, max };
    searchParams.priceMin = min;
    searchParams.priceMax = max;
  }

  const brand = knownBrands.find((item) => query.toLowerCase().includes(item.toLowerCase()));
  if (brand) {
    conditions.brand = brand;
    searchParams.brand = brand;
  }

  const color = knownColors.find((item) => query.includes(item));
  if (color) {
    conditions.color = color;
    searchParams.color = color;
  }

  const rating = matchNumber(query, /(?:评分|评价|好评).*?(\d(?:\.\d)?)/);
  if (rating !== null) {
    conditions.rating = { min: rating };
    searchParams.ratingMin = rating;
  }

  if (query.includes('官方')) {
    conditions.store_type = 'official';
    searchParams.storeType = 'official';
  } else if (query.includes('旗舰')) {
    conditions.store_type = 'flagship';
    searchParams.storeType = 'flagship';
  }

  return { conditions, searchParams };
}

export async function parseFilterQueryWithProvider(
  query: string,
  provider?: AIProvider
): Promise<ParsedFilter> {
  if (provider?.parseFilterQuery) {
    try {
      const conditions = await provider.parseFilterQuery(query);
      return {
        conditions,
        searchParams: filterConditionsToSearchParams(conditions)
      };
    } catch {
      return parseFilterQuery(query);
    }
  }

  return parseFilterQuery(query);
}

export function filterConditionsToSearchParams(conditions: FilterConditions): ParsedFilter['searchParams'] {
  const color = Array.isArray(conditions.color) ? conditions.color[0] : conditions.color;

  return {
    brand: conditions.brand,
    color,
    priceMin: conditions.price?.min,
    priceMax: conditions.price?.max,
    ratingMin: conditions.rating?.min,
    storeType: conditions.store_type
  };
}

function matchNumber(value: string, pattern: RegExp): number | null {
  const match = value.match(pattern);
  return match ? Number(match[1]) : null;
}
