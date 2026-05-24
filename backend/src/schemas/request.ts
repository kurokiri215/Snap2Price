import { z } from 'zod';

import { productAttributesSchema, storeTypeSchema } from './product.js';

export const recognizeRequestSchema = z.object({
  image: z.string().min(1, 'image is required'),
  sessionId: z.string().uuid().optional()
});

export const searchRequestSchema = z.object({
  keywords: z.array(z.string()).optional().default([]),
  category: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  color: z.string().optional(),
  priceMin: z.number().nonnegative().optional(),
  priceMax: z.number().nonnegative().optional(),
  ratingMin: z.number().min(0).max(5).optional(),
  salesMin: z.number().int().nonnegative().optional(),
  storeType: storeTypeSchema.optional(),
  limit: z.number().int().positive().max(100).optional().default(50)
});

export const parseFilterRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  query: z.string().min(1, 'query is required'),
  base: searchRequestSchema.partial().optional()
});

export const sortProductsRequestSchema = z.object({
  products: z.array(z.unknown()).optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  color: z.string().optional(),
  sortBy: z.enum(['comprehensive', 'price', 'sales', 'rating']).default('comprehensive'),
  order: z.enum(['asc', 'desc']).default('desc'),
  limit: z.number().int().positive().max(100).optional().default(50)
});

export const correctProductRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  attributes: productAttributesSchema,
  attribute: z.enum(['category', 'brand', 'model', 'color', 'size']),
  value: z.string().trim().min(1, 'value is required'),
  limit: z.number().int().positive().max(100).optional().default(50)
});

export type RecognizeRequest = z.infer<typeof recognizeRequestSchema>;
export type SearchRequest = z.infer<typeof searchRequestSchema>;
export type ParseFilterRequest = z.infer<typeof parseFilterRequestSchema>;
export type SortProductsRequest = z.infer<typeof sortProductsRequestSchema>;
export type CorrectProductRequest = z.infer<typeof correctProductRequestSchema>;
