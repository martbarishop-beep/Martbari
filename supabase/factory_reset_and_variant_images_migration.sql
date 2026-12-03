-- ============================================================================
-- MartBari — Factory Reset RPC & Multi-Image Variant Gallery Migration
-- Safe & idempotent: can be executed multiple times in Supabase SQL Editor.
-- ============================================================================

-- 1. Add multi-image support (image_urls jsonb array) on public.product_variants
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Backfill image_urls from existing image_url where empty
UPDATE public.product_variants
SET image_urls = jsonb_build_array(image_url)
WHERE image_url IS NOT NULL
  AND btrim(image_url) <> ''
  AND (image_urls IS NULL OR jsonb_array_length(image_urls) = 0);

-- Update public_product_variants view so storefront receives image_urls cleanly
CREATE OR REPLACE VIEW public.public_product_variants AS
SELECT
  pv.id,
  pv.product_id,
  pv.name_bn,
  pv.name_en,
  pv.sku,
  pv.price_override,
  pv.stock,
  pv.image_url,
  pv.image_urls,
  pv.is_active
FROM public.product_variants pv
JOIN public.products p ON p.id = pv.product_id
WHERE pv.is_active = true AND p.is_active = true;

GRANT SELECT ON public.public_product_variants TO anon, authenticated;

-- 2. Super-Admin Factory Reset RPC
--    Deletes ONLY user-selected demo & test store entities while strictly preserving:
--    - profiles (admin/manager/staff accounts)
--    - settings (logo, favicon, phone, email, delivery fees, bKash/Nagad, pixels)
--    - pages (About, Return Policy, Privacy Policy, Terms & Conditions)
--    - database schema & couriers config
CREATE OR REPLACE FUNCTION public.factory_reset_data(
  p_targets jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_products           boolean := COALESCE((p_targets ->> 'products')::boolean, true);
  v_categories         boolean := COALESCE((p_targets ->> 'categories')::boolean, true);
  v_brands             boolean := COALESCE((p_targets ->> 'brands')::boolean, true);
  v_suppliers          boolean := COALESCE((p_targets ->> 'suppliers')::boolean, true);
  v_coupons            boolean := COALESCE((p_targets ->> 'coupons')::boolean, true);
  v_reviews            boolean := COALESCE((p_targets ->> 'reviews')::boolean, true);
  v_banners            boolean := COALESCE((p_targets ->> 'banners')::boolean, true);
  v_orders             boolean := COALESCE((p_targets ->> 'orders')::boolean, true);
  v_customers          boolean := COALESCE((p_targets ->> 'customers')::boolean, true);
  v_supplier_orders    boolean := COALESCE((p_targets ->> 'supplier_orders')::boolean, true);
  v_courier_settlement boolean := COALESCE((p_targets ->> 'courier_settlements')::boolean, true);
  v_supplier_payments  boolean := COALESCE((p_targets ->> 'supplier_payments')::boolean, true);
  v_expenses           boolean := COALESCE((p_targets ->> 'expenses')::boolean, true);

  c_settlement_orders  int := 0;
  c_settlements        int := 0;
  c_sup_pay_orders     int := 0;
  c_sup_payments       int := 0;
  c_sup_orders         int := 0;
  c_expenses           int := 0;
  c_order_history      int := 0;
  c_order_items        int := 0;
  c_orders             int := 0;
  c_customers          int := 0;
  c_reviews            int := 0;
  c_coupons            int := 0;
  c_banners            int := 0;
  c_product_images     int := 0;
  c_product_variants   int := 0;
  c_products           int := 0;
  c_categories         int := 0;
  c_brands             int := 0;
  c_suppliers          int := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only primary admin can execute a factory reset.';
  END IF;

  -- Authorize bypass of immutability delete guard strictly within this transaction
  PERFORM set_config('app.purge_test_data', 'on', true);

  -- 1. Courier Settlements
  IF v_courier_settlement THEN
    DELETE FROM public.settlement_orders;
    GET DIAGNOSTICS c_settlement_orders = ROW_COUNT;

    DELETE FROM public.courier_settlements;
    GET DIAGNOSTICS c_settlements = ROW_COUNT;
  END IF;

  -- 2. Supplier Payments
  IF v_supplier_payments THEN
    DELETE FROM public.supplier_payment_orders;
    GET DIAGNOSTICS c_sup_pay_orders = ROW_COUNT;

    DELETE FROM public.supplier_payments;
    GET DIAGNOSTICS c_sup_payments = ROW_COUNT;
  END IF;

  -- 3. Supplier Orders (respect any kept supplier_payment_orders if supplier_payments unchecked)
  IF v_supplier_orders THEN
    DELETE FROM public.supplier_orders so
    WHERE NOT EXISTS (
      SELECT 1 FROM public.supplier_payment_orders spo WHERE spo.supplier_order_id = so.id
    );
    GET DIAGNOSTICS c_sup_orders = ROW_COUNT;
  END IF;

  -- 4. Expenses
  IF v_expenses THEN
    DELETE FROM public.expenses;
    GET DIAGNOSTICS c_expenses = ROW_COUNT;
  END IF;

  -- 5. Orders & child order records (respect any kept financial ledger FKs)
  IF v_orders THEN
    DELETE FROM public.order_status_history osh
    WHERE NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.order_id = osh.order_id)
      AND NOT EXISTS (SELECT 1 FROM public.settlement_orders st WHERE st.order_id = osh.order_id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_payment_orders spo WHERE spo.order_id = osh.order_id);
    GET DIAGNOSTICS c_order_history = ROW_COUNT;

    DELETE FROM public.order_items oi
    WHERE NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.order_id = oi.order_id)
      AND NOT EXISTS (SELECT 1 FROM public.settlement_orders st WHERE st.order_id = oi.order_id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_payment_orders spo WHERE spo.order_id = oi.order_id);
    GET DIAGNOSTICS c_order_items = ROW_COUNT;

    DELETE FROM public.orders o
    WHERE NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.order_id = o.id)
      AND NOT EXISTS (SELECT 1 FROM public.settlement_orders st WHERE st.order_id = o.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_payment_orders spo WHERE spo.order_id = o.id);
    GET DIAGNOSTICS c_orders = ROW_COUNT;
  END IF;

  -- 6. Customers (orders.customer_id is ON DELETE SET NULL)
  IF v_customers THEN
    DELETE FROM public.customers;
    GET DIAGNOSTICS c_customers = ROW_COUNT;
  END IF;

  -- 7. Reviews, Coupons, Banners
  IF v_reviews THEN
    DELETE FROM public.reviews;
    GET DIAGNOSTICS c_reviews = ROW_COUNT;
  END IF;

  IF v_coupons THEN
    DELETE FROM public.coupons;
    GET DIAGNOSTICS c_coupons = ROW_COUNT;
  END IF;

  IF v_banners THEN
    DELETE FROM public.banners;
    GET DIAGNOSTICS c_banners = ROW_COUNT;
  END IF;

  -- 8. Products, Product Images, Product Variants
  IF v_products THEN
    DELETE FROM public.product_images;
    GET DIAGNOSTICS c_product_images = ROW_COUNT;

    DELETE FROM public.product_variants;
    GET DIAGNOSTICS c_product_variants = ROW_COUNT;

    DELETE FROM public.products;
    GET DIAGNOSTICS c_products = ROW_COUNT;
  END IF;

  -- 9. Categories (clear parent links first for safe delete, preserve if products remain linked)
  IF v_categories THEN
    UPDATE public.categories SET parent_id = NULL WHERE parent_id IS NOT NULL;
    DELETE FROM public.categories c
    WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.category_id = c.id);
    GET DIAGNOSTICS c_categories = ROW_COUNT;
  END IF;

  -- 10. Brands
  IF v_brands THEN
    DELETE FROM public.brands b
    WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.brand_id = b.id);
    GET DIAGNOSTICS c_brands = ROW_COUNT;
  END IF;

  -- 11. Suppliers (respect any remaining supplier_orders / supplier_payments)
  IF v_suppliers THEN
    UPDATE public.products SET supplier_id = NULL WHERE supplier_id IS NOT NULL;
    DELETE FROM public.suppliers s
    WHERE NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.supplier_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_payments sp WHERE sp.supplier_id = s.id);
    GET DIAGNOSTICS c_suppliers = ROW_COUNT;
  END IF;

  -- Mark demo visibility OFF & purged while keeping ALL store branding/payment/delivery settings intact
  UPDATE public.settings
  SET
    show_demo_data = false,
    demo_data_purged = true,
    updated_at = now()
  WHERE id = 1;

  -- Log factory reset audit event
  INSERT INTO public.activity_logs (user_id, action, entity, entity_id, details)
  VALUES (
    auth.uid(),
    'FACTORY_RESET',
    'settings',
    '1',
    jsonb_build_object(
      'targets', p_targets,
      'deleted', jsonb_build_object(
        'products', c_products,
        'product_images', c_product_images,
        'product_variants', c_product_variants,
        'categories', c_categories,
        'brands', c_brands,
        'suppliers', c_suppliers,
        'coupons', c_coupons,
        'reviews', c_reviews,
        'banners', c_banners,
        'orders', c_orders,
        'order_items', c_order_items,
        'order_status_history', c_order_history,
        'customers', c_customers,
        'supplier_orders', c_sup_orders,
        'courier_settlements', c_settlements,
        'settlement_orders', c_settlement_orders,
        'supplier_payments', c_sup_payments,
        'supplier_payment_orders', c_sup_pay_orders,
        'expenses', c_expenses
      )
    )
  );

  RETURN jsonb_build_object(
    'deleted', jsonb_build_object(
      'products', c_products,
      'product_images', c_product_images,
      'product_variants', c_product_variants,
      'categories', c_categories,
      'brands', c_brands,
      'suppliers', c_suppliers,
      'coupons', c_coupons,
      'reviews', c_reviews,
      'banners', c_banners,
      'orders', c_orders,
      'customers', c_customers,
      'supplier_orders', c_sup_orders,
      'courier_settlements', c_settlements,
      'supplier_payments', c_sup_payments,
      'expenses', c_expenses
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.factory_reset_data(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.factory_reset_data(jsonb) TO authenticated;
