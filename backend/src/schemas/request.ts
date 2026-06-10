import { z } from 'zod';

import { productAttributesSchema, productSchema, storeTypeSchema } from './product.js';

const apiFormatSchema = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value;
    const normalized = value.trim().toLowerCase();
    if (['volcengine', 'ark', 'doubao', '豆包', '方舟'].includes(normalized)) {
      return 'volcengine-ark';
    }
    if (['openai', 'openai compatible'].includes(normalized)) {
      return 'openai-compatible';
    }
    return value;
  },
  z.enum(['openai-compatible', 'volcengine-ark', 'ollama'])
);

export const aiRuntimeSchema = z.object({
  mode: z.enum(['mock', 'llm']).default('mock'),
  apiFormat: apiFormatSchema.default('openai-compatible'),
  baseUrl: z.string().url().optional().or(z.literal('')),
  apiKey: z.string().optional().default(''),
  model: z.string().optional().default('')
});

export const runtimeConfigSchema = z
  .object({
    dataSource: z.enum(['mock', 'postgres']).default('mock'),
    vision: aiRuntimeSchema.optional(),
    text: aiRuntimeSchema.optional()
  })
  .optional();

export const recognizeRequestSchema = z.object({
  image: z.string().min(1, 'image is required'),
  sessionId: z.string().uuid().optional(),
  runtime: runtimeConfigSchema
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
  limit: z.number().int().positive().max(100).optional().default(50),
  runtime: runtimeConfigSchema
});

export const parseFilterRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  query: z.string().min(1, 'query is required'),
  base: searchRequestSchema.partial().optional(),
  runtime: runtimeConfigSchema
});

export const sortProductsRequestSchema = z.object({
  products: z.array(z.unknown()).optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  color: z.string().optional(),
  sortBy: z.enum(['comprehensive', 'price', 'sales', 'rating']).default('comprehensive'),
  order: z.enum(['asc', 'desc']).default('desc'),
  limit: z.number().int().positive().max(100).optional().default(50),
  runtime: runtimeConfigSchema
});

export const correctProductRequestSchema = z.object({
  sessionId: z.string().uuid().optional(),
  attributes: productAttributesSchema,
  attribute: z.enum(['category', 'brand', 'model', 'color', 'size']),
  value: z.string().trim().min(1, 'value is required'),
  limit: z.number().int().positive().max(100).optional().default(50),
  runtime: runtimeConfigSchema
});

export const suggestionRequestSchema = searchRequestSchema.partial().extend({
  products: z.array(productSchema).optional(),
  limit: z.number().int().positive().max(100).optional().default(50)
});

export type RecognizeRequest = z.infer<typeof recognizeRequestSchema>;
export type SearchRequest = z.infer<typeof searchRequestSchema>;
export type ParseFilterRequest = z.infer<typeof parseFilterRequestSchema>;
export type SortProductsRequest = z.infer<typeof sortProductsRequestSchema>;
export type CorrectProductRequest = z.infer<typeof correctProductRequestSchema>;
export type SuggestionRequest = z.infer<typeof suggestionRequestSchema>;
export type RuntimeConfig = NonNullable<z.infer<typeof runtimeConfigSchema>>;
export type AIRuntimeConfig = z.infer<typeof aiRuntimeSchema>;
