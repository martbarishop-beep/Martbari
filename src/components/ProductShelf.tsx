import React from 'react';
import type { Brand } from '../types';
import { ProductCard } from './ProductCard';
import type { ProductReviewStats, StorefrontProduct } from './QuickViewModal';
import { ProductPlaceholderCard } from './StorefrontPlaceholder';

export interface ProductShelfProps {
  products: StorefrontProduct[];
  brandsMap?: Map<string, Brand>;
  reviewsStatsMap?: Map<string, ProductReviewStats>;
  showFlashProgress?: boolean;
  tone?: 'light' | 'dark';
  viewAllTo?: string;
  viewAllLabel?: string;
  mobileInitialLimit?: number;
  placeholderCount?: number;
}

export const ProductShelf: React.FC<ProductShelfProps> = React.memo(
  ({ products, brandsMap, reviewsStatsMap, placeholderCount = 0 }) => {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {products.map((product) => (
          <div key={product.id} className="min-w-0">
            <ProductCard
              product={product}
              brandsMap={brandsMap}
              reviewStats={reviewsStatsMap?.get(product.id) ?? null}
            />
          </div>
        ))}
        {Array.from({ length: placeholderCount }).map((_, idx) => (
          <div key={`prod-ph-${idx}`} className="min-w-0">
            <ProductPlaceholderCard />
          </div>
        ))}
      </div>
    );
  },
);

ProductShelf.displayName = 'ProductShelf';
