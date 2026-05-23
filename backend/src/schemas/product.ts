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

export const suggestionCardSchema = z.object({
  type: z.string(),
  title: z.string(),
  description: z.string(),
  action: z.enum(['sort', 'filter', 'search']),
  params: z.record(z.unknown()),
  priority: z.number().int().min(1).max(5)
});

export type Product = z.infer<typeof productSchema>;
export type ProductAttributes = z.infer<typeof productAttributesSchema>;
export type FilterConditions = z.infer<typeof filterConditionsSchema>;
export type SuggestionCard = z.infer<typeof suggestionCardSchema>;
export type Platform = z.infer<typeof platformSchema>;

