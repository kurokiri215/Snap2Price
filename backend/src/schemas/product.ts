import { z } from 'zod';

export const platformSchema = z.enum(['taobao', 'jd', 'pdd']);
export const storeTypeSchema = z.enum(['official', 'flagship', 'regular']);

export const productSchema = z.object({
  id: z.string().uuid(),
  platform: platformSchema,
  title: z.string(),
  category: z.string(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  price: z.number().nonnegative(),
  original_price: z.number().nonnegative().nullable(),
  color: z.string().nullable(),
  size: z.string().nullable(),
  image_url: z.string(),
  product_url: z.string(),
  sales: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5),
  review_count: z.number().int().nonnegative(),
  store: z.object({
    name: z.string(),
    type: storeTypeSchema,
    rating: z.number().min(0).max(5)
  }),
  tags: z.array(z.string()),
  attributes: z.record(z.string())
});

export const productAttributesSchema = z.object({
  category: z.string(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  color: z.string().nullable(),
  size: z.string().nullable(),
  price_range: z
    .object({
      min: z.number().nonnegative(),
      max: z.number().nonnegative()
    })
    .nullable(),
  keywords: z.array(z.string()),
  confidence: z.number().min(0).max(1)
});

export const filterConditionsSchema = z.object({
  price: z
    .object({
      min: z.number().nonnegative().optional(),
      max: z.number().nonnegative().optional()
    })
    .optional(),
  color: z.union([z.string(), z.array(z.string())]).optional(),
  brand: z.string().optional(),
  rating: z
    .object({
      min: z.number().min(0).max(5).optional()
    })
    .optional(),
  sales: z
    .object({
      min: z.number().int().nonnegative().optional()
    })
    .optional(),
  store_type: storeTypeSchema.optional()
});

const suggestionBaseSchema = z.object({
  type: z.string(),
  title: z.string(),
  description: z.string(),
  priority: z.number().int().min(1).max(5)
});

const suggestionAttributeFilterSchema = z
  .object({
    field: z.enum(['brand', 'color', 'size', 'category']),
    value: z.string().min(1)
  })
  .strict();

const sortSuggestionParamsSchema = z
  .object({
    sortBy: z.enum(['price', 'sales', 'rating', 'comprehensive']),
    order: z.enum(['asc', 'desc']),
    groupBy: z.enum(['platform']).optional()
  })
  .strict();

const filterSuggestionParamsSchema = z
  .object({
    store_types: z.array(storeTypeSchema).min(1).optional(),
    store_type: storeTypeSchema.optional(),
    ratingMin: z.number().min(0).max(5).optional(),
    filters: z.array(suggestionAttributeFilterSchema).min(1).optional()
  })
  .strict()
  .refine(
    (params) =>
      params.store_types !== undefined ||
      params.store_type !== undefined ||
      params.ratingMin !== undefined ||
      params.filters !== undefined,
    'filter params must include store_types, store_type, ratingMin, or filters'
  );

const searchSuggestionParamsSchema = z
  .object({
    strategy: z.enum(['similar_style', 'broaden_search']).optional(),
    category: z.string().min(1).optional(),
    color: z.string().min(1).optional(),
    keywords: z.array(z.string().min(1)).optional(),
    limit: z.number().int().positive().max(100).optional()
  })
  .strict();

export const suggestionCardSchema = z.discriminatedUnion('action', [
  suggestionBaseSchema.extend({
    action: z.literal('sort'),
    params: sortSuggestionParamsSchema
  }),
  suggestionBaseSchema.extend({
    action: z.literal('filter'),
    params: filterSuggestionParamsSchema
  }),
  suggestionBaseSchema.extend({
    action: z.literal('search'),
    params: searchSuggestionParamsSchema
  })
]);

export type Product = z.infer<typeof productSchema>;
export type ProductAttributes = z.infer<typeof productAttributesSchema>;
export type FilterConditions = z.infer<typeof filterConditionsSchema>;
export type SuggestionCard = z.infer<typeof suggestionCardSchema>;
export type Platform = z.infer<typeof platformSchema>;
