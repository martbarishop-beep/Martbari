-- Non-destructive migration: Add video_url column to products and expose it in public_products view
-- Safe to run multiple times (idempotent)

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS video_url text;

CREATE OR REPLACE VIEW public.public_products AS
SELECT
  id,
  name_bn,
  name_en,
  slug,
  short_desc_bn,
  short_desc_en,
  description_bn,
  description_en,
  specifications,
  price,
  sale_price,
  sale_starts_at,
  sale_ends_at,
  stock,
  low_stock_threshold,
  sku,
  barcode,
  brand_id,
  category_id,
  warranty_bn,
  warranty_en,
  weight_grams,
  is_active,
  is_featured,
  is_new,
  track_stock,
  seo_title_bn,
  seo_title_en,
  seo_desc_bn,
  seo_desc_en,
  estimated_delivery_days,
  created_at,
  updated_at,
  is_demo,
  video_url
FROM public.products
WHERE is_active = true
  AND COALESCE(is_archived, false) = false;

GRANT SELECT ON public.public_products TO anon, authenticated;
