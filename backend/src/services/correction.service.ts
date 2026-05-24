import type { ProductAttributes } from '../schemas/product.js';
import type { CorrectProductRequest } from '../schemas/request.js';

export function correctProductAttributes(request: CorrectProductRequest): ProductAttributes {
  const next: ProductAttributes = {
    ...request.attributes,
    [request.attribute]: request.value,
    confidence: Math.min(request.attributes.confidence, 0.95)
  };

  return {
    ...next,
    keywords: buildKeywords(next)
  };
}

function buildKeywords(attributes: ProductAttributes): string[] {
  return [attributes.category, attributes.brand, attributes.model, attributes.color]
    .filter((value): value is string => Boolean(value?.trim()))
    .slice(0, 6);
}
