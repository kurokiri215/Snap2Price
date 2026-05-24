import type { Product } from '../schemas/product.js';

export type SortBy = 'comprehensive' | 'price' | 'sales' | 'rating';
export type SortOrder = 'asc' | 'desc';

export function sortProducts(products: Product[], sortBy: SortBy, order: SortOrder): Product[] {
  const direction = order === 'asc' ? 1 : -1;

  return [...products].sort((left, right) => {
    const leftValue = valueForSort(left, sortBy);
    const rightValue = valueForSort(right, sortBy);
    return (leftValue - rightValue) * direction;
  });
}

function valueForSort(product: Product, sortBy: SortBy): number {
  switch (sortBy) {
    case 'price':
      return product.price;
    case 'sales':
      return product.sales;
    case 'rating':
      return product.rating;
    case 'comprehensive':
      return product.rating * 40 + Math.log10(product.sales + 1) * 20 - product.price / 1000;
  }
}
