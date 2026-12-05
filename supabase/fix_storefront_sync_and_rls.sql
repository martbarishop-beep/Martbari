-- ============================================================================
-- MartBari — Unified Storefront Sync, Campaigns, Images & RLS Fix
-- Safe & Idempotent: Run this entire script once in Supabase Dashboard -> SQL Editor
-- ============================================================================
-- Covers:
-- 1. Optional columns on products, product_variants, categories, brands, banners,
--    coupons, reviews, settings, orders (safe ADD COLUMN IF NOT EXISTS)
-- 2. Complete public.campaigns & public.campaign_products tables, indexes, triggers & RLS
-- 3. public.is_product_publicly_visible(uuid) helper + refreshed views:
--    public.public_products & public.public_product_variants
-- 4. Storefront public SELECT RLS + least-privilege anon grants (writes admin/staff only;
--    private tables orders/customers/suppliers/coupons/couriers/expenses/profiles remain
--    strictly inaccessible to anon)
-- 5. Storage buckets public = true + safe storage.objects RLS (staff-only writes)
-- 6. Safe normalization of /sign/ or /authenticated/ storage URLs to /object/public/
--    across all media tables (handles jsonb vs array safely)
-- 7. Schedule-safe validate_coupon() & phone-normalized track_order() RPCs
-- 8. PostgREST schema cache reload
-- ============================================================================

-- 0. Ensure updated_at trigger helper exists
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 1. Ensure optional storefront columns exist safely across core tables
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
  ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS label_bn text,
  ADD COLUMN IF NOT EXISTS label_en text,
  ADD COLUMN IF NOT EXISTS subtitle_bn text,
  ADD COLUMN IF NOT EXISTS subtitle_en text,
  ADD COLUMN IF NOT EXISTS price_badge_bn text,
  ADD COLUMN IF NOT EXISTS price_badge_en text,
  ADD COLUMN IF NOT EXISTS button_text_bn text,
  ADD COLUMN IF NOT EXISTS button_text_en text,
  ADD COLUMN IF NOT EXISTS secondary_button_text_bn text,
  ADD COLUMN IF NOT EXISTS secondary_button_text_en text,
  ADD COLUMN IF NOT EXISTS secondary_link_url text,
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS show_demo_data boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS demo_data_purged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS number_style text NOT NULL DEFAULT 'en';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS courier_id uuid REFERENCES public.couriers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS courier_name text,
  ADD COLUMN IF NOT EXISTS tracking_code text,
  ADD COLUMN IF NOT EXISTS tracking_url text,
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false;

-- 2. Create public.campaigns & public.campaign_products if missing
CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label_bn text,
  label_en text,
  title_bn text NOT NULL,
  title_en text NOT NULL,
  description_bn text,
  description_en text,
  image_url text,
  button_text_bn text,
  button_text_en text,
  button_link text,
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.campaign_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, product_id)
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'campaigns_valid_schedule_chk'
      AND conrelid = 'public.campaigns'::regclass
  ) THEN
    ALTER TABLE public.campaigns
      ADD CONSTRAINT campaigns_valid_schedule_chk
      CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_campaigns_active_sort
  ON public.campaigns (is_active, sort_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaigns_schedule
  ON public.campaigns (starts_at, ends_at)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_campaigns_is_demo
  ON public.campaigns (is_demo);

CREATE INDEX IF NOT EXISTS idx_campaign_products_campaign_sort
  ON public.campaign_products (campaign_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_campaign_products_product
  ON public.campaign_products (product_id);

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Security-definer helper for child-table RLS product visibility check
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

-- 4. Enable RLS & apply strict public-read / admin-write policies for storefront tables
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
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

DROP POLICY IF EXISTS "campaigns_public_select_active" ON public.campaigns;
CREATE POLICY "campaigns_public_select_active"
  ON public.campaigns FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND (starts_at IS NULL OR now() >= starts_at)
    AND (ends_at IS NULL OR now() <= ends_at)
  );

DROP POLICY IF EXISTS "campaigns_admin_all" ON public.campaigns;
CREATE POLICY "campaigns_admin_all"
  ON public.campaigns FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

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

DROP POLICY IF EXISTS "campaign_products_admin_all" ON public.campaign_products;
CREATE POLICY "campaign_products_admin_all"
  ON public.campaign_products FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_public_select_approved" ON public.reviews;
CREATE POLICY "reviews_public_select_approved"
  ON public.reviews FOR SELECT
  TO anon, authenticated
  USING (is_approved = true);

DROP POLICY IF EXISTS "reviews_public_insert_pending" ON public.reviews;
CREATE POLICY "reviews_public_insert_pending"
  ON public.reviews FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    is_approved = false
    AND rating BETWEEN 1 AND 5
    AND public.is_product_publicly_visible(product_id)
  );

DROP POLICY IF EXISTS "reviews_admin_all" ON public.reviews;
CREATE POLICY "reviews_admin_all"
  ON public.reviews FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "pages_public_select_active" ON public.pages;
CREATE POLICY "pages_public_select_active"
  ON public.pages FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "pages_admin_all" ON public.pages;
CREATE POLICY "pages_admin_all"
  ON public.pages FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "settings_public_select" ON public.settings;
CREATE POLICY "settings_public_select"
  ON public.settings FOR SELECT
  TO anon, authenticated
  USING (true);

-- 5. Recreate public views & apply least-privilege table grants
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

-- Public storefront read-only tables & views
REVOKE INSERT, UPDATE, DELETE ON
  public.categories,
  public.brands,
  public.product_variants,
  public.product_images,
  public.banners,
  public.campaigns,
  public.campaign_products,
  public.pages,
  public.settings
FROM anon;

REVOKE UPDATE, DELETE ON public.reviews FROM anon;

GRANT SELECT ON
  public.categories,
  public.brands,
  public.product_variants,
  public.product_images,
  public.reviews,
  public.banners,
  public.campaigns,
  public.campaign_products,
  public.pages,
  public.settings,
  public.public_products,
  public.public_product_variants
TO anon, authenticated;

GRANT INSERT ON public.reviews TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.campaigns,
  public.campaign_products,
  public.reviews,
  public.pages
TO authenticated;

-- Keep private / admin-only tables strictly locked against direct anon access
REVOKE ALL ON
  public.products,
  public.orders,
  public.order_items,
  public.order_status_history,
  public.customers,
  public.suppliers,
  public.coupons,
  public.couriers,
  public.expenses,
  public.activity_logs,
  public.profiles
FROM anon;

-- 6. Storage buckets public = true + staff-only writes / public reads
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

-- 7. Normalize any /sign/ or /authenticated/ storage URLs to permanent /object/public/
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

UPDATE public.campaigns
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

-- 8. Phone normalization helper + track_order() & validate_coupon() RPCs
CREATE OR REPLACE FUNCTION public.normalize_bd_phone(p_raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean text;
BEGIN
  v_clean := regexp_replace(
    translate(btrim(COALESCE(p_raw, '')), '০১২৩৪৫৬৭৮৯', '0123456789'),
    '[\s\-\(\)\+]+',
    '',
    'g'
  );
  IF v_clean ~ '^8801[3-9][0-9]{8}$' THEN
    RETURN substr(v_clean, 3);
  ELSIF v_clean ~ '^1[3-9][0-9]{8}$' THEN
    RETURN '0' || v_clean;
  END IF;
  RETURN v_clean;
END;
$$;

CREATE OR REPLACE FUNCTION public.validate_coupon(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_discount numeric(12, 2) := 0;
  v_clean_code text := upper(btrim(COALESCE(p_code, '')));
  v_show_demo boolean := true;
BEGIN
  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'empty_code');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = v_clean_code
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'not_found');
  END IF;

  IF COALESCE(v_coupon.is_demo, false) THEN
    SELECT COALESCE(show_demo_data, true) INTO v_show_demo
    FROM public.settings
    WHERE id = 1;

    IF NOT COALESCE(v_show_demo, true) THEN
      RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'not_found');
    END IF;
  END IF;

  IF v_coupon.starts_at IS NOT NULL AND now() < v_coupon.starts_at THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'not_started');
  END IF;

  IF v_coupon.ends_at IS NOT NULL AND now() > v_coupon.ends_at THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'expired');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'discount_amount', 0, 'reason', 'usage_limit_reached');
  END IF;

  IF COALESCE(p_subtotal, 0) < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'discount_amount', 0,
      'reason', 'min_order_not_met',
      'min_order_amount', v_coupon.min_order_amount
    );
  END IF;

  IF v_coupon.type = 'percent' THEN
    v_discount := round((COALESCE(p_subtotal, 0) * v_coupon.value) / 100.0, 2);
    IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
      v_discount := v_coupon.max_discount;
    END IF;
  ELSE
    v_discount := v_coupon.value;
  END IF;

  IF v_discount > COALESCE(p_subtotal, 0) THEN
    v_discount := COALESCE(p_subtotal, 0);
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'type', v_coupon.type,
    'value', v_coupon.value,
    'discount_amount', v_discount,
    'is_demo', COALESCE(v_coupon.is_demo, false)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.track_order(
  p_order_number text,
  p_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_items jsonb;
  v_timeline jsonb;
  v_clean_order text := upper(btrim(COALESCE(p_order_number, '')));
  v_clean_phone text := public.normalize_bd_phone(p_phone);
BEGIN
  IF v_clean_order = '' OR v_clean_phone = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE upper(btrim(order_number)) = v_clean_order
    AND public.normalize_bd_phone(phone) = v_clean_phone
    AND COALESCE(is_void, false) = false
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'product_name', oi.product_name,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      )
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'status', h.status,
        'note', h.note,
        'created_at', h.created_at
      )
      ORDER BY h.created_at ASC
    ),
    '[]'::jsonb
  ) INTO v_timeline
  FROM public.order_status_history h
  WHERE h.order_id = v_order.id;

  RETURN jsonb_build_object(
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'subtotal', v_order.subtotal,
    'discount_amount', v_order.discount_amount,
    'delivery_charge', v_order.delivery_charge,
    'total', v_order.total,
    'district', v_order.district,
    'courier_name', v_order.courier_name,
    'tracking_code', v_order.tracking_code,
    'tracking_url', v_order.tracking_url,
    'created_at', v_order.created_at,
    'items', v_items,
    'timeline', v_timeline
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_order(text, text) TO anon, authenticated;

-- 9. Reload PostgREST schema cache so API picks up all tables, views & RPCs immediately
NOTIFY pgrst, 'reload schema';
