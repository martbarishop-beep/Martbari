-- ============================================================================
-- MartBari — One-Time Demo Data Isolation & Safe Permanent Purge Migration
-- Safe & idempotent: can be run once on any existing MartBari Supabase DB.
-- ============================================================================

-- 1. Settings flags: global storefront visibility + permanent purge state
ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS show_demo_data boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS demo_data_purged boolean NOT NULL DEFAULT false;

-- 2. Strict is_demo flag on all demo-capable catalog & content tables
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.brands     ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.suppliers  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.products   ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.coupons    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.reviews    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.banners    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_products_is_demo   ON public.products (is_demo);
CREATE INDEX IF NOT EXISTS idx_categories_is_demo ON public.categories (is_demo);
CREATE INDEX IF NOT EXISTS idx_brands_is_demo     ON public.brands (is_demo);
CREATE INDEX IF NOT EXISTS idx_banners_is_demo    ON public.banners (is_demo);

-- 3. Backfill is_demo = true ONLY for original MartBari seeded demo records
--    (Any real items added by the store owner remain is_demo = false)
UPDATE public.categories
SET is_demo = true
WHERE is_demo = false
  AND slug IN (
    'smart-watches',
    'headphones',
    'earbuds',
    'home-appliances',
    'lighting',
    'mobile-accessories'
  );

UPDATE public.brands
SET is_demo = true
WHERE is_demo = false
  AND slug IN ('apextime', 'soundwave', 'luminahome');

UPDATE public.suppliers
SET is_demo = true
WHERE is_demo = false
  AND name IN ('Dhaka Gadget Wholesale', 'Chattogram Home Tech Hub');

UPDATE public.products
SET is_demo = true
WHERE is_demo = false
  AND (
    slug IN (
      'apextime-pro-amoled-watch',
      'apextime-ultra-fitness-watch',
      'apextime-lite-slim-watch',
      'soundwave-anc-studio-headphones',
      'soundwave-bass-pro-wireless',
      'soundwave-pods-pro-earbuds',
      'soundwave-mini-air-buds',
      'soundwave-gaming-buds-x',
      'luminahome-digital-smart-kettle',
      'luminahome-portable-usb-blender',
      'luminahome-mist-desk-fan',
      'luminahome-eyecare-desk-lamp',
      'luminahome-motion-sensor-light',
      'apextime-10000mah-power-bank',
      'apextime-33w-gan-charger-kit'
    )
    OR sku IN (
      'MB-SW-001', 'MB-SW-002', 'MB-SW-003',
      'MB-HP-001', 'MB-HP-002',
      'MB-EB-001', 'MB-EB-002', 'MB-EB-003',
      'MB-HA-001', 'MB-HA-002', 'MB-HA-003',
      'MB-LT-001', 'MB-LT-002',
      'MB-MA-001', 'MB-MA-002'
    )
  );

UPDATE public.coupons
SET is_demo = true
WHERE is_demo = false
  AND upper(code) IN ('WELCOME10', 'FREESHIP');

UPDATE public.banners
SET is_demo = true
WHERE is_demo = false
  AND link_url IN (
    '/category/smart-watches',
    '/category/headphones',
    '/category/earbuds',
    '/category/home-appliances',
    '/category/lighting',
    '/category/mobile-accessories'
  );

UPDATE public.reviews
SET is_demo = true
WHERE is_demo = false
  AND product_id IN (SELECT id FROM public.products WHERE is_demo = true)
  AND customer_name IN (
    'Tanvir Ahmed',
    'Nusrat Jahan',
    'Mahmudul Hasan',
    'Farhana Islam',
    'Ariful Haque'
  );

-- 4. Update public_products view so storefront queries can filter is_demo cleanly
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
  is_demo
FROM public.products
WHERE is_active = true;

GRANT SELECT ON public.public_products TO anon, authenticated;

-- 5. Enforce show_demo_data inside public.validate_coupon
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

-- 6. Authenticated Super-Admin RPC: Permanently Delete ONLY is_demo = true Records
--    Preserves ALL real records and skips any demo record referenced by real orders/products.
CREATE OR REPLACE FUNCTION public.purge_demo_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_del_reviews    int := 0;
  v_del_coupons    int := 0;
  v_del_banners    int := 0;
  v_del_images     int := 0;
  v_del_variants   int := 0;
  v_del_products   int := 0;
  v_del_categories int := 0;
  v_del_brands     int := 0;
  v_del_suppliers  int := 0;

  v_skip_products   int := 0;
  v_skip_categories int := 0;
  v_skip_brands     int := 0;
  v_skip_suppliers  int := 0;

  v_deletable_product_ids uuid[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only primary admin can permanently purge demo data.';
  END IF;

  -- Identify demo products NOT referenced by any order_items
  SELECT COALESCE(array_agg(p.id), ARRAY[]::uuid[])
  INTO v_deletable_product_ids
  FROM public.products p
  WHERE p.is_demo = true
    AND NOT EXISTS (
      SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id
    );

  SELECT count(*)::int
  INTO v_skip_products
  FROM public.products p
  WHERE p.is_demo = true
    AND EXISTS (
      SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id
    );

  -- Delete demo reviews (strictly is_demo = true)
  DELETE FROM public.reviews
  WHERE is_demo = true;
  GET DIAGNOSTICS v_del_reviews = ROW_COUNT;

  -- Delete demo coupons (strictly is_demo = true)
  DELETE FROM public.coupons
  WHERE is_demo = true;
  GET DIAGNOSTICS v_del_coupons = ROW_COUNT;

  -- Delete demo banners (strictly is_demo = true)
  DELETE FROM public.banners
  WHERE is_demo = true;
  GET DIAGNOSTICS v_del_banners = ROW_COUNT;

  -- Delete gallery images & variants belonging strictly to deletable demo products
  IF array_length(v_deletable_product_ids, 1) IS NOT NULL THEN
    DELETE FROM public.product_images
    WHERE product_id = ANY(v_deletable_product_ids);
    GET DIAGNOSTICS v_del_images = ROW_COUNT;

    DELETE FROM public.product_variants
    WHERE product_id = ANY(v_deletable_product_ids);
    GET DIAGNOSTICS v_del_variants = ROW_COUNT;

    DELETE FROM public.products
    WHERE id = ANY(v_deletable_product_ids)
      AND is_demo = true;
    GET DIAGNOSTICS v_del_products = ROW_COUNT;
  END IF;

  -- Delete unused demo categories (skip any linked to real or preserved products)
  DELETE FROM public.categories c
  WHERE c.is_demo = true
    AND NOT EXISTS (
      SELECT 1 FROM public.products p WHERE p.category_id = c.id
    );
  GET DIAGNOSTICS v_del_categories = ROW_COUNT;

  SELECT count(*)::int
  INTO v_skip_categories
  FROM public.categories c
  WHERE c.is_demo = true;

  -- Delete unused demo brands (skip any linked to real or preserved products)
  DELETE FROM public.brands b
  WHERE b.is_demo = true
    AND NOT EXISTS (
      SELECT 1 FROM public.products p WHERE p.brand_id = b.id
    );
  GET DIAGNOSTICS v_del_brands = ROW_COUNT;

  SELECT count(*)::int
  INTO v_skip_brands
  FROM public.brands b
  WHERE b.is_demo = true;

  -- Delete unused demo suppliers (skip any linked to products, supplier_orders, or payments)
  DELETE FROM public.suppliers s
  WHERE s.is_demo = true
    AND NOT EXISTS (SELECT 1 FROM public.products p WHERE p.supplier_id = s.id)
    AND NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.supplier_id = s.id)
    AND NOT EXISTS (SELECT 1 FROM public.supplier_payments sp WHERE sp.supplier_id = s.id);
  GET DIAGNOSTICS v_del_suppliers = ROW_COUNT;

  SELECT count(*)::int
  INTO v_skip_suppliers
  FROM public.suppliers s
  WHERE s.is_demo = true;

  -- Persist permanent purge state & disable demo visibility
  UPDATE public.settings
  SET
    show_demo_data = false,
    demo_data_purged = true,
    updated_at = now()
  WHERE id = 1;

  -- Audit log
  INSERT INTO public.activity_logs (user_id, action, entity, entity_id, details)
  VALUES (
    auth.uid(),
    'PURGE_DEMO_DATA',
    'settings',
    '1',
    jsonb_build_object(
      'deleted', jsonb_build_object(
        'products', v_del_products,
        'product_images', v_del_images,
        'variants', v_del_variants,
        'banners', v_del_banners,
        'coupons', v_del_coupons,
        'reviews', v_del_reviews,
        'categories', v_del_categories,
        'brands', v_del_brands,
        'suppliers', v_del_suppliers
      ),
      'skipped', jsonb_build_object(
        'products', v_skip_products,
        'categories', v_skip_categories,
        'brands', v_skip_brands,
        'suppliers', v_skip_suppliers
      )
    )
  );

  RETURN jsonb_build_object(
    'deleted', jsonb_build_object(
      'products', v_del_products,
      'product_images', v_del_images,
      'variants', v_del_variants,
      'banners', v_del_banners,
      'coupons', v_del_coupons,
      'reviews', v_del_reviews,
      'categories', v_del_categories,
      'brands', v_del_brands,
      'suppliers', v_del_suppliers
    ),
    'skipped', jsonb_build_object(
      'products', v_skip_products,
      'categories', v_skip_categories,
      'brands', v_skip_brands,
      'suppliers', v_skip_suppliers
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.purge_demo_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purge_demo_data() TO authenticated;
