/**
 * Shared storefront pricing helpers matching PostgreSQL create_order() schedule rules:
 * a sale_price is active only when > 0, strictly less than regular price,
 * and now() falls within [sale_starts_at, sale_ends_at] when those bounds are set.
 */
export interface SaleSchedulableProduct {
  price: number;
  sale_price?: number | null;
  sale_starts_at?: string | null;
  sale_ends_at?: string | null;
}

export function isProductSaleActive(
  product: SaleSchedulableProduct | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!product) return false;
  if (product.sale_price === null || product.sale_price === undefined) return false;

  const regularPrice = Number(product.price);
  const salePrice = Number(product.sale_price);
  if (!Number.isFinite(regularPrice) || !Number.isFinite(salePrice)) return false;
  if (salePrice <= 0 || salePrice >= regularPrice) return false;

  if (product.sale_starts_at) {
    const startMs = Date.parse(product.sale_starts_at);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }

  if (product.sale_ends_at) {
    const endMs = Date.parse(product.sale_ends_at);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }

  return true;
}

export function getProductEffectivePrice(
  product: SaleSchedulableProduct,
  nowMs: number = Date.now(),
): number {
  return isProductSaleActive(product, nowMs)
    ? Number(product.sale_price)
    : Number(product.price);
}
