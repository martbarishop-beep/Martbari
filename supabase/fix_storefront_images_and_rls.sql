-- ============================================================================
-- MartBari — Fix Storefront Product & Media Images for Logged-Out Visitors
-- Safe & Idempotent: Run this script once in Supabase Dashboard -> SQL Editor
-- ============================================================================
-- Root causes resolved by this migration:
-- 1. product_images / product_variants / campaign_products RLS SELECT policies
--    previously ran EXISTS (SELECT 1 FROM public.products ...) as the calling
--    role (anon). Because public.products only allows authenticated admin/manager
--    rows directly (to protect cost_price & supplier fields), anon always saw
--    FALSE and received 0 image rows on the storefront.
-- 2. Ensures all storefront public media storage buckets are public = true and
--    allows anon + authenticated SELECT on storage.objects (writes remain staff-only).
-- 3. Normalizes any previously saved Supabase /sign/ or /authenticated/ storage
--    URLs in the database to permanent /storage/v1/object/public/ URLs.
-- 4. Refreshes public_products & public_product_variants views and PostgREST schema.
-- ============================================================================

-- 1. Ensure optional columns referenced by views/policies exist safely
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS video_url text;

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

-- 2. Security-definer helper so child-table RLS can check active product status
--    without exposing sensitive columns (cost_price, supplier_id, etc.) on products.
CREATE OR REPLACE FUNCTION public.is_product_publicly_visible(p_product_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.id = p_product_id
      AND p.is_active = true
      AND COALESCE(p.is_archived, false) = false
  );
$$;

REVOKE ALL ON FUNCTION public.is_product_publicly_visible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_product_publicly_visible(uuid) TO anon, authenticated;

-- 3. Fix public SELECT RLS policies for storefront tables
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_images_public_select" ON public.product_images;
CREATE POLICY "product_images_public_select"
  ON public.product_images FOR SELECT
  TO anon, authenticated
  USING (public.is_product_publicly_visible(product_id));

DROP POLICY IF EXISTS "product_variants_public_select_active" ON public.product_variants;
CREATE POLICY "product_variants_public_select_active"
  ON public.product_variants FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND public.is_product_publicly_visible(product_id)
  );

DROP POLICY IF EXISTS "categories_public_select_active" ON public.categories;
CREATE POLICY "categories_public_select_active"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND COALESCE(is_archived, false) = false);

DROP POLICY IF EXISTS "brands_public_select_active" ON public.brands;
CREATE POLICY "brands_public_select_active"
  ON public.brands FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND COALESCE(is_archived, false) = false);

DROP POLICY IF EXISTS "banners_public_select_active" ON public.banners;
CREATE POLICY "banners_public_select_active"
  ON public.banners FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "settings_public_select" ON public.settings;
CREATE POLICY "settings_public_select"
  ON public.settings FOR SELECT
  TO anon, authenticated
  USING (true);

DO $$
BEGIN
  IF to_regclass('public.campaigns') IS NOT NULL THEN
    ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
    GRANT SELECT ON public.campaigns TO anon, authenticated;

    DROP POLICY IF EXISTS "campaigns_public_select_active" ON public.campaigns;
    CREATE POLICY "campaigns_public_select_active"
      ON public.campaigns FOR SELECT
      TO anon, authenticated
      USING (
        is_active = true
        AND (starts_at IS NULL OR now() >= starts_at)
        AND (ends_at IS NULL OR now() <= ends_at)
      );
  END IF;

  IF to_regclass('public.campaign_products') IS NOT NULL THEN
    ALTER TABLE public.campaign_products ENABLE ROW LEVEL SECURITY;
    GRANT SELECT ON public.campaign_products TO anon, authenticated;

    DROP POLICY IF EXISTS "campaign_products_public_select" ON public.campaign_products;
    CREATE POLICY "campaign_products_public_select"
      ON public.campaign_products FOR SELECT
      TO anon, authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.campaigns c
          WHERE c.id = campaign_products.campaign_id
            AND c.is_active = true
            AND (c.starts_at IS NULL OR now() >= c.starts_at)
            AND (c.ends_at IS NULL OR now() <= c.ends_at)
        )
        AND public.is_product_publicly_visible(campaign_products.product_id)
      );
  END IF;
END $$;

-- 4. Recreate public views & ensure storefront SELECT grants
DROP VIEW IF EXISTS public.public_product_variants;
DROP VIEW IF EXISTS public.public_products;

CREATE VIEW public.public_products AS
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

CREATE VIEW public.public_product_variants AS
SELECT
  pv.id,
  pv.product_id,
  pv.name_bn,
  pv.name_en,
  pv.sku,
  pv.price_override,
  pv.stock,
  pv.image_url,
  pv.is_active,
  pv.image_urls
FROM public.product_variants pv
JOIN public.products p ON p.id = pv.product_id
WHERE pv.is_active = true
  AND p.is_active = true
  AND COALESCE(p.is_archived, false) = false;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.categories,
  public.brands,
  public.product_variants,
  public.product_images,
  public.reviews,
  public.banners,
  public.pages,
  public.settings,
  public.public_products,
  public.public_product_variants
TO anon, authenticated;

-- 5. Ensure public media storage buckets & safe storage.objects RLS
--    Only storefront media buckets are made public; private/unknown buckets stay untouched.
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', true),
  ('site-assets', 'site-assets', true),
  ('category-images', 'category-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

UPDATE storage.buckets
SET public = true
WHERE id IN ('products', 'categories')
  AND public = false;

DROP POLICY IF EXISTS "martbari_storage_public_read" ON storage.objects;
CREATE POLICY "martbari_storage_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id IN (
      'product-images',
      'site-assets',
      'category-images',
      'products',
      'categories'
    )
  );

DROP POLICY IF EXISTS "martbari_storage_staff_insert" ON storage.objects;
CREATE POLICY "martbari_storage_staff_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN (
      'product-images',
      'site-assets',
      'category-images',
      'products',
      'categories'
    )
    AND public.is_staff()
  );

DROP POLICY IF EXISTS "martbari_storage_staff_update" ON storage.objects;
CREATE POLICY "martbari_storage_staff_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN (
      'product-images',
      'site-assets',
      'category-images',
      'products',
      'categories'
    )
    AND public.is_staff()
  )
  WITH CHECK (
    bucket_id IN (
      'product-images',
      'site-assets',
      'category-images',
      'products',
      'categories'
    )
    AND public.is_staff()
  );

DROP POLICY IF EXISTS "martbari_storage_staff_delete" ON storage.objects;
CREATE POLICY "martbari_storage_staff_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN (
      'product-images',
      'site-assets',
      'category-images',
      'products',
      'categories'
    )
    AND public.is_staff()
  );

-- 6. Normalize any saved Supabase /sign/ or /authenticated/ storage URLs in DB
--    to permanent /storage/v1/object/public/<bucket>/<path> URLs.
UPDATE public.product_images
SET image_url = regexp_replace(
  image_url,
  '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
  '\1/storage/v1/object/public/\4'
)
WHERE image_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

UPDATE public.product_variants
SET image_url = regexp_replace(
  image_url,
  '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
  '\1/storage/v1/object/public/\4'
)
WHERE image_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

DO $$
DECLARE
  v_col_type text;
BEGIN
  SELECT data_type INTO v_col_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'product_variants'
    AND column_name = 'image_urls';

  IF v_col_type = 'jsonb' THEN
    EXECUTE $q$
      UPDATE public.product_variants
      SET image_urls = COALESCE(
        (
          SELECT jsonb_agg(
            regexp_replace(
              u,
              '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
              '\1/storage/v1/object/public/\4'
            )
          )
          FROM jsonb_array_elements_text(image_urls) AS u
        ),
        '[]'::jsonb
      )
      WHERE jsonb_typeof(image_urls) = 'array'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(image_urls) AS u
          WHERE u ~ '/storage/v1/(object|render/image)/(sign|authenticated)/'
        );
    $q$;
  ELSIF v_col_type = 'ARRAY' THEN
    EXECUTE $q$
      UPDATE public.product_variants
      SET image_urls = ARRAY(
        SELECT regexp_replace(
          u,
          '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
          '\1/storage/v1/object/public/\4'
        )
        FROM unnest(image_urls) AS u
      )
      WHERE EXISTS (
        SELECT 1
        FROM unnest(image_urls) AS u
        WHERE u ~ '/storage/v1/(object|render/image)/(sign|authenticated)/'
      );
    $q$;
  END IF;
END $$;

UPDATE public.categories
SET image_url = regexp_replace(
  image_url,
  '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
  '\1/storage/v1/object/public/\4'
)
WHERE image_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

UPDATE public.brands
SET logo_url = regexp_replace(
  logo_url,
  '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
  '\1/storage/v1/object/public/\4'
)
WHERE logo_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

UPDATE public.banners
SET image_url = regexp_replace(
  image_url,
  '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
  '\1/storage/v1/object/public/\4'
)
WHERE image_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

UPDATE public.settings
SET
  logo_url = CASE
    WHEN logo_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/'
      THEN regexp_replace(
        logo_url,
        '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
        '\1/storage/v1/object/public/\4'
      )
    ELSE logo_url
  END,
  favicon_url = CASE
    WHEN favicon_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/'
      THEN regexp_replace(
        favicon_url,
        '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
        '\1/storage/v1/object/public/\4'
      )
    ELSE favicon_url
  END
WHERE logo_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/'
   OR favicon_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';

DO $$
BEGIN
  IF to_regclass('public.campaigns') IS NOT NULL THEN
    UPDATE public.campaigns
    SET image_url = regexp_replace(
      image_url,
      '^([^?#]*)/storage/v1/(object|render/image)/(sign|authenticated)/([^?#]+?)(\?.*)?$',
      '\1/storage/v1/object/public/\4'
    )
    WHERE image_url ~ '/storage/v1/(object|render/image)/(sign|authenticated)/';
  END IF;
END $$;

-- 7. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
