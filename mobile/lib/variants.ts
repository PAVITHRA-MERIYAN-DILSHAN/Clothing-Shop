import { Product } from './types';

const uniq = (a: string[]) => [...new Set(a)];

// Products with variants have stock per size + colour. Older products fall back to product.stock.
export const sizesOf = (p: Product) =>
  p.variants?.length ? uniq(p.variants.map((v) => v.size).filter(Boolean)) : p.sizes ?? [];

export const colorsOf = (p: Product, size: string | null) =>
  p.variants?.length
    ? uniq(p.variants.filter((v) => !size || v.size === size).map((v) => v.color).filter(Boolean))
    : p.colors ?? [];

export function stockFor(p: Product, size: string | null, color: string | null) {
  if (!p.variants?.length) return p.stock;
  return p.variants.find((v) => v.size === (size ?? '') && v.color === (color ?? ''))?.stock ?? 0;
}

export const sizeInStock = (p: Product, size: string) =>
  p.variants?.length ? p.variants.some((v) => v.size === size && v.stock > 0) : p.stock > 0;
