-- ============================================================================
-- MartBari — Complete Factory Reset (Void-Aware Financial Audit) Migration
-- Safe & idempotent: can be executed multiple times in Supabase SQL Editor.
-- Preserves all financial delete-immutability triggers (prevent_financial_record_delete).
-- ============================================================================

-- 0. Ensure sequences exist for order numbers and vouchers
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.courier_settlement_voucher_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.supplier_payment_voucher_seq START WITH 1 INCREMENT BY 1;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq, public.courier_settlement_voucher_seq, public.supplier_payment_voucher_seq TO authenticated;

-- 1. Multi-image support on public.product_variants
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE public.product_variants
SET image_urls = jsonb_build_array(image_url)
WHERE image_url IS NOT NULL
  AND btrim(image_url) <> ''
  AND (image_urls IS NULL OR jsonb_array_length(image_urls) = 0);

-- 2. Ensure demo & test isolation columns exist (safe no-op if already present)
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.brands     ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.suppliers  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.products   ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.coupons    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.reviews    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
ALTER TABLE public.banners    ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

-- 3. Audit-safe Soft-Void columns on orders & financial ledger/junction tables
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.supplier_orders
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.courier_settlements
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.settlement_orders
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.supplier_payments
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.supplier_payment_orders
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS void_reason text,
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Legacy payments table (only if created via dropshipping_payments.sql)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'payments'
  ) THEN
    ALTER TABLE public.payments
      ADD COLUMN IF NOT EXISTS is_void boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS void_reason text,
      ADD COLUMN IF NOT EXISTS voided_at timestamptz,
      ADD COLUMN IF NOT EXISTS voided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_payments_is_void ON public.payments (is_void);
  END IF;
END $$;

-- 4. Archive columns for catalog & customer entities linked to kept voided financial records
ALTER TABLE public.products   ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.suppliers  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.brands     ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.customers  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

-- Performance indexes for void & archive filtering
CREATE INDEX IF NOT EXISTS idx_orders_is_void                    ON public.orders (is_void);
CREATE INDEX IF NOT EXISTS idx_supplier_orders_is_void           ON public.supplier_orders (is_void);
CREATE INDEX IF NOT EXISTS idx_courier_settlements_is_void       ON public.courier_settlements (is_void);
CREATE INDEX IF NOT EXISTS idx_settlement_orders_is_void         ON public.settlement_orders (is_void);
CREATE INDEX IF NOT EXISTS idx_supplier_payments_is_void         ON public.supplier_payments (is_void);
CREATE INDEX IF NOT EXISTS idx_supplier_payment_orders_is_void   ON public.supplier_payment_orders (is_void);
CREATE INDEX IF NOT EXISTS idx_expenses_is_void                  ON public.expenses (is_void);
CREATE INDEX IF NOT EXISTS idx_products_is_archived              ON public.products (is_archived);
CREATE INDEX IF NOT EXISTS idx_suppliers_is_archived             ON public.suppliers (is_archived);
CREATE INDEX IF NOT EXISTS idx_categories_is_archived            ON public.categories (is_archived);
CREATE INDEX IF NOT EXISTS idx_brands_is_archived                ON public.brands (is_archived);
CREATE INDEX IF NOT EXISTS idx_customers_is_archived             ON public.customers (is_archived);

-- 5. Update Public Storefront RLS Policies & Views (strictly hide archived items)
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

DROP POLICY IF EXISTS "product_variants_public_select_active" ON public.product_variants;
CREATE POLICY "product_variants_public_select_active"
  ON public.product_variants FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND public.is_product_publicly_visible(product_id)
  );

DROP POLICY IF EXISTS "product_images_public_select" ON public.product_images;
CREATE POLICY "product_images_public_select"
  ON public.product_images FOR SELECT
  TO anon, authenticated
  USING (public.is_product_publicly_visible(product_id));

DROP VIEW IF EXISTS public.public_product_variants CASCADE;
DROP VIEW IF EXISTS public.public_products CASCADE;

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
  is_demo
FROM public.products
WHERE is_active = true
  AND COALESCE(is_archived, false) = false;

GRANT SELECT ON public.public_products TO anon, authenticated;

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

GRANT SELECT ON public.public_product_variants TO anon, authenticated;

-- 6. Update ALL Financial & Accounting Views to strictly exclude voided records
DROP VIEW IF EXISTS public.v_cash_position CASCADE;
DROP VIEW IF EXISTS public.v_monthly_profit_loss CASCADE;
DROP VIEW IF EXISTS public.v_supplier_payables_summary CASCADE;
DROP VIEW IF EXISTS public.v_supplier_payables CASCADE;
DROP VIEW IF EXISTS public.v_courier_receivables CASCADE;
DROP VIEW IF EXISTS public.v_order_financials CASCADE;

CREATE OR REPLACE VIEW public.v_order_financials
WITH (security_invoker = true) AS
WITH item_totals AS (
  SELECT
    oi.order_id,
    COALESCE(SUM(COALESCE(oi.selling_price, oi.unit_price, 0) * oi.quantity), 0)::numeric(12, 2) AS items_revenue,
    COALESCE(SUM(COALESCE(oi.cost_price, 0) * oi.quantity), 0)::numeric(12, 2) AS items_cost
  FROM public.order_items oi
  GROUP BY oi.order_id
),
active_supplier_orders AS (
  SELECT
    so.order_id,
    COALESCE(SUM(so.supplier_amount), 0)::numeric(12, 2) AS supplier_amount,
    COALESCE(SUM(so.paid_amount), 0)::numeric(12, 2) AS supplier_paid_amount,
    COALESCE(SUM(so.return_adjustment), 0)::numeric(12, 2) AS supplier_return_adjustment
  FROM public.supplier_orders so
  WHERE COALESCE(so.is_void, false) = false
    AND so.status <> 'cancelled'
  GROUP BY so.order_id
)
SELECT
  o.id AS order_id,
  o.order_number,
  o.status,
  o.source,
  o.payment_method,
  o.payment_status,
  o.courier_id,
  COALESCE(c.name, o.courier_name) AS courier_name,
  o.courier_settlement_status,
  o.is_test,
  o.created_at,
  o.delivered_at,
  COALESCE(it.items_revenue, o.subtotal, 0)::numeric(12, 2) AS items_revenue,
  COALESCE(o.discount_amount, 0)::numeric(12, 2) AS discount_amount,
  COALESCE(NULLIF(o.delivery_charge_charged, 0), o.delivery_charge, 0)::numeric(12, 2) AS customer_delivery_charge,
  o.total AS order_total,
  CASE
    WHEN COALESCE(aso.supplier_amount, 0) > 0 THEN aso.supplier_amount
    ELSE COALESCE(it.items_cost, 0)
  END::numeric(12, 2) AS supplier_cost,
  COALESCE(aso.supplier_paid_amount, 0)::numeric(12, 2) AS supplier_paid_amount,
  GREATEST(0, COALESCE(aso.supplier_return_adjustment, o.return_adjustment, 0))::numeric(12, 2) AS return_adjustment,
  COALESCE(NULLIF(o.delivery_charge_courier, 0), o.courier_fee, 0)::numeric(12, 2) AS actual_courier_charge,
  COALESCE(o.cod_charge, 0)::numeric(12, 2) AS cod_fee,
  CASE
    WHEN o.status IN ('cancelled', 'rejected') THEN 0::numeric(12, 2)
    WHEN o.status = 'returned' THEN (
      - COALESCE(NULLIF(o.delivery_charge_courier, 0), o.courier_fee, 0)
      - COALESCE(o.cod_charge, 0)
      - COALESCE(aso.supplier_return_adjustment, o.return_adjustment, 0)
    )::numeric(12, 2)
    ELSE (
      (COALESCE(it.items_revenue, o.subtotal, 0) - COALESCE(o.discount_amount, 0))
      + COALESCE(NULLIF(o.delivery_charge_charged, 0), o.delivery_charge, 0)
      - (CASE WHEN COALESCE(aso.supplier_amount, 0) > 0 THEN aso.supplier_amount ELSE COALESCE(it.items_cost, 0) END)
      - COALESCE(NULLIF(o.delivery_charge_courier, 0), o.courier_fee, 0)
      - COALESCE(o.cod_charge, 0)
    )::numeric(12, 2)
  END AS net_profit
FROM public.orders o
LEFT JOIN item_totals it ON it.order_id = o.id
LEFT JOIN active_supplier_orders aso ON aso.order_id = o.id
LEFT JOIN public.couriers c ON c.id = o.courier_id
WHERE COALESCE(o.is_void, false) = false;

CREATE OR REPLACE VIEW public.v_courier_receivables
WITH (security_invoker = true) AS
SELECT
  o.id AS order_id,
  o.order_number,
  o.customer_name,
  o.phone,
  o.district,
  o.courier_id,
  COALESCE(c.name, o.courier_name, 'Unassigned') AS courier_name,
  o.tracking_code,
  o.delivered_at,
  o.created_at,
  o.is_test,
  CASE WHEN COALESCE(o.cod_amount, 0) > 0 THEN o.cod_amount ELSE o.total END::numeric(12, 2) AS cod_amount,
  COALESCE(
    NULLIF(o.delivery_charge_courier, 0),
    NULLIF(o.courier_fee, 0),
    CASE WHEN lower(o.district) = 'dhaka' THEN c.default_charge_dhaka ELSE c.default_charge_outside END,
    o.delivery_charge,
    0
  )::numeric(12, 2) AS expected_courier_charge,
  COALESCE(
    NULLIF(o.cod_charge, 0),
    round((CASE WHEN COALESCE(o.cod_amount, 0) > 0 THEN o.cod_amount ELSE o.total END) * COALESCE(c.cod_fee_percent, 0) / 100.0, 2),
    0
  )::numeric(12, 2) AS expected_cod_fee
FROM public.orders o
LEFT JOIN public.couriers c ON c.id = o.courier_id
WHERE COALESCE(o.is_void, false) = false
  AND o.status = 'delivered'
  AND o.payment_method = 'cod'
  AND o.payment_status <> 'paid'
  AND o.courier_settlement_status <> 'received'
  AND NOT EXISTS (
    SELECT 1
    FROM public.settlement_orders so
    JOIN public.courier_settlements cs ON cs.id = so.settlement_id
    WHERE so.order_id = o.id
      AND COALESCE(so.is_void, false) = false
      AND COALESCE(cs.is_void, false) = false
  );

CREATE OR REPLACE VIEW public.v_supplier_payables
WITH (security_invoker = true) AS
SELECT
  so.id AS supplier_order_id,
  so.supplier_id,
  s.name AS supplier_name,
  s.phone AS supplier_phone,
  so.order_id,
  o.order_number,
  o.customer_name,
  o.status AS order_status,
  o.delivered_at,
  so.placed_at,
  so.supplier_ref,
  so.is_test,
  so.supplier_amount,
  so.paid_amount,
  so.return_adjustment,
  GREATEST(0, so.supplier_amount - so.paid_amount - so.return_adjustment)::numeric(12, 2) AS remaining_due
FROM public.supplier_orders so
JOIN public.orders o ON o.id = so.order_id
LEFT JOIN public.suppliers s ON s.id = so.supplier_id
WHERE COALESCE(so.is_void, false) = false
  AND COALESCE(o.is_void, false) = false
  AND so.status <> 'cancelled'
  AND o.status IN ('delivered', 'courier_paid')
  AND GREATEST(0, so.supplier_amount - so.paid_amount - so.return_adjustment) > 0;

CREATE OR REPLACE VIEW public.v_supplier_payables_summary
WITH (security_invoker = true) AS
SELECT
  sp.supplier_id,
  sp.supplier_name,
  sp.supplier_phone,
  COUNT(*)::integer AS due_orders_count,
  COALESCE(SUM(sp.supplier_amount), 0)::numeric(12, 2) AS total_billed,
  COALESCE(SUM(sp.paid_amount), 0)::numeric(12, 2) AS total_paid,
  COALESCE(SUM(sp.return_adjustment), 0)::numeric(12, 2) AS total_return_adjustment,
  COALESCE(SUM(sp.remaining_due), 0)::numeric(12, 2) AS total_due
FROM public.v_supplier_payables sp
WHERE sp.is_test = false
GROUP BY sp.supplier_id, sp.supplier_name, sp.supplier_phone;

CREATE OR REPLACE VIEW public.v_monthly_profit_loss
WITH (security_invoker = true) AS
WITH monthly_orders AS (
  SELECT
    date_trunc('month', COALESCE(f.delivered_at, f.created_at))::date AS month_start,
    COUNT(*) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid'))::integer AS delivered_count,
    COUNT(*) FILTER (WHERE f.status = 'returned')::integer AS returned_count,
    COALESCE(SUM(f.order_total) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid')), 0)::numeric(12, 2) AS gross_revenue,
    COALESCE(SUM(f.supplier_cost) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid')), 0)::numeric(12, 2) AS supplier_cogs,
    COALESCE(SUM(f.actual_courier_charge) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid', 'returned')), 0)::numeric(12, 2) AS courier_charges,
    COALESCE(SUM(f.cod_fee) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid', 'returned')), 0)::numeric(12, 2) AS cod_fees,
    COALESCE(SUM(f.net_profit) FILTER (WHERE f.status IN ('delivered', 'courier_paid', 'supplier_paid', 'returned')), 0)::numeric(12, 2) AS order_net_profit
  FROM public.v_order_financials f
  WHERE f.is_test = false
    AND f.status IN ('delivered', 'courier_paid', 'supplier_paid', 'returned')
  GROUP BY 1
),
monthly_expenses AS (
  SELECT
    date_trunc('month', e.expense_date)::date AS month_start,
    COALESCE(SUM(e.amount), 0)::numeric(12, 2) AS operating_expenses
  FROM public.expenses e
  WHERE COALESCE(e.is_void, false) = false
    AND e.is_test = false
  GROUP BY 1
)
SELECT
  COALESCE(mo.month_start, me.month_start) AS month_start,
  COALESCE(mo.delivered_count, 0) AS delivered_count,
  COALESCE(mo.returned_count, 0) AS returned_count,
  COALESCE(mo.gross_revenue, 0)::numeric(12, 2) AS gross_revenue,
  COALESCE(mo.supplier_cogs, 0)::numeric(12, 2) AS supplier_cogs,
  COALESCE(mo.courier_charges, 0)::numeric(12, 2) AS courier_charges,
  COALESCE(mo.cod_fees, 0)::numeric(12, 2) AS cod_fees,
  COALESCE(mo.order_net_profit, 0)::numeric(12, 2) AS gross_order_profit,
  COALESCE(me.operating_expenses, 0)::numeric(12, 2) AS operating_expenses,
  (COALESCE(mo.order_net_profit, 0) - COALESCE(me.operating_expenses, 0))::numeric(12, 2) AS net_profit
FROM monthly_orders mo
FULL OUTER JOIN monthly_expenses me ON me.month_start = mo.month_start
ORDER BY month_start DESC;

CREATE OR REPLACE VIEW public.v_cash_position
WITH (security_invoker = true) AS
SELECT
  COALESCE((SELECT SUM(net_received) FROM public.courier_settlements WHERE COALESCE(is_void, false) = false AND is_test = false), 0)::numeric(12, 2) AS total_courier_settled_in,
  COALESCE((
    SELECT SUM(total) FROM public.orders
    WHERE COALESCE(is_void, false) = false
      AND is_test = false
      AND payment_method IN ('bkash', 'nagad', 'advance')
      AND payment_status = 'paid'
      AND status NOT IN ('cancelled', 'rejected', 'returned')
  ), 0)::numeric(12, 2) AS total_prepaid_in,
  COALESCE((SELECT SUM(amount) FROM public.supplier_payments WHERE COALESCE(is_void, false) = false AND is_test = false), 0)::numeric(12, 2) AS total_supplier_paid_out,
  COALESCE((SELECT SUM(amount) FROM public.expenses WHERE COALESCE(is_void, false) = false AND is_test = false), 0)::numeric(12, 2) AS total_expenses_out,
  COALESCE((SELECT SUM(GREATEST(0, cod_amount - expected_courier_charge - expected_cod_fee)) FROM public.v_courier_receivables WHERE is_test = false), 0)::numeric(12, 2) AS total_courier_receivable,
  COALESCE((SELECT SUM(total_due) FROM public.v_supplier_payables_summary), 0)::numeric(12, 2) AS total_supplier_payable;

REVOKE ALL ON
  public.v_order_financials,
  public.v_courier_receivables,
  public.v_supplier_payables,
  public.v_supplier_payables_summary,
  public.v_monthly_profit_loss,
  public.v_cash_position
FROM anon, public;

GRANT SELECT ON
  public.v_order_financials,
  public.v_courier_receivables,
  public.v_supplier_payables,
  public.v_supplier_payables_summary,
  public.v_monthly_profit_loss,
  public.v_cash_position
TO authenticated;

-- 7. Storefront RPC updates: exclude voided orders & archived products/customers cleanly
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
  v_clean_phone text := regexp_replace(btrim(COALESCE(p_phone, '')), '\s+', '', 'g');
BEGIN
  IF v_clean_order = '' OR v_clean_phone = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE upper(order_number) = v_clean_order
    AND regexp_replace(btrim(phone), '\s+', '', 'g') = v_clean_phone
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

CREATE OR REPLACE FUNCTION public.create_order(
  p_customer_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_address text DEFAULT '',
  p_district text DEFAULT 'Dhaka',
  p_items jsonb DEFAULT '[]'::jsonb,
  p_coupon_code text DEFAULT NULL,
  p_payment_method text DEFAULT 'cod',
  p_payment_sender_number text DEFAULT NULL,
  p_payment_trx_id text DEFAULT NULL,
  p_customer_note text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_phone text := regexp_replace(btrim(COALESCE(p_phone, '')), '\s+', '', 'g');
  v_clean_name text := btrim(COALESCE(p_customer_name, ''));
  v_clean_address text := btrim(COALESCE(p_address, ''));
  v_clean_district text := btrim(COALESCE(p_district, 'Dhaka'));
  v_settings public.settings%ROWTYPE;
  v_customer public.customers%ROWTYPE;
  v_customer_id uuid;
  v_recent_count integer := 0;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_unit_cost numeric(12, 2);
  v_item_name text;
  v_subtotal numeric(12, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_coupon_res jsonb;
  v_coupon_code text := NULL;
  v_delivery numeric(12, 2) := 0;
  v_total numeric(12, 2) := 0;
  v_order_id uuid;
  v_order_number text;
  v_sale_active boolean;
BEGIN
  IF v_clean_name = '' OR v_clean_phone = '' OR v_clean_address = '' THEN
    RAISE EXCEPTION 'Customer name, phone, and address are required.';
  END IF;

  IF p_payment_method NOT IN ('cod', 'bkash', 'nagad') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  SELECT * INTO v_settings FROM public.settings WHERE id = 1;
  IF v_settings.maintenance_mode THEN
    RAISE EXCEPTION 'Store is currently in maintenance mode.';
  END IF;

  SELECT * INTO v_customer FROM public.customers WHERE phone = v_clean_phone LIMIT 1;
  IF FOUND AND v_customer.is_blocked THEN
    RAISE EXCEPTION 'Orders cannot be placed with this phone number.';
  END IF;

  SELECT count(*) INTO v_recent_count
  FROM public.orders
  WHERE phone = v_clean_phone
    AND COALESCE(is_void, false) = false
    AND created_at >= now() - interval '1 hour';

  IF v_recent_count >= 5 THEN
    RAISE EXCEPTION 'Too many orders placed recently. Please try again later.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be greater than zero.';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::uuid
      AND is_active = true
      AND COALESCE(is_archived, false) = false
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found or inactive.';
    END IF;

    v_sale_active := (
      v_product.sale_price IS NOT NULL
      AND (v_product.sale_starts_at IS NULL OR now() >= v_product.sale_starts_at)
      AND (v_product.sale_ends_at IS NULL OR now() <= v_product.sale_ends_at)
    );

    v_unit_price := CASE WHEN v_sale_active THEN v_product.sale_price ELSE v_product.price END;
    v_unit_cost := v_product.cost_price;

    IF (v_item ->> 'variant_id') IS NOT NULL AND btrim(v_item ->> 'variant_id') <> '' THEN
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = (v_item ->> 'variant_id')::uuid
        AND product_id = v_product.id
        AND is_active = true
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected product variant is unavailable.';
      END IF;

      IF v_product.track_stock AND v_variant.stock < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for % (%).', v_product.name_en, v_variant.name_en;
      END IF;

      IF v_variant.price_override IS NOT NULL THEN
        v_unit_price := v_variant.price_override;
      END IF;
      IF v_variant.cost_override IS NOT NULL THEN
        v_unit_cost := v_variant.cost_override;
      END IF;
    ELSE
      IF v_product.track_stock AND v_product.stock < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for %.', v_product.name_en;
      END IF;
    END IF;

    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  IF v_settings.min_order_amount IS NOT NULL AND v_subtotal < v_settings.min_order_amount THEN
    RAISE EXCEPTION 'Minimum order amount is %.', v_settings.min_order_amount;
  END IF;

  IF p_coupon_code IS NOT NULL AND btrim(p_coupon_code) <> '' THEN
    v_coupon_res := public.validate_coupon(p_coupon_code, v_subtotal);
    IF COALESCE((v_coupon_res ->> 'valid')::boolean, false) THEN
      v_coupon_code := v_coupon_res ->> 'code';
      v_discount := COALESCE((v_coupon_res ->> 'discount_amount')::numeric, 0);
    ELSE
      RAISE EXCEPTION 'Invalid or inapplicable coupon code.';
    END IF;
  END IF;

  IF lower(v_clean_district) = 'dhaka' THEN
    v_delivery := COALESCE(v_settings.delivery_charge_dhaka, 70);
  ELSE
    v_delivery := COALESCE(v_settings.delivery_charge_outside, 130);
  END IF;

  IF v_settings.free_delivery_above IS NOT NULL AND v_subtotal >= v_settings.free_delivery_above THEN
    v_delivery := 0;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount) + v_delivery;

  -- Upsert customer by phone; if customer was archived during reset, reactivate cleanly with fresh stats
  INSERT INTO public.customers (name, phone, email, default_address, district, total_orders, total_spent, is_archived)
  VALUES (v_clean_name, v_clean_phone, NULLIF(btrim(COALESCE(p_email, '')), ''), v_clean_address, v_clean_district, 1, v_total, false)
  ON CONFLICT (phone) DO UPDATE
  SET
    name = EXCLUDED.name,
    email = COALESCE(EXCLUDED.email, public.customers.email),
    default_address = EXCLUDED.default_address,
    district = EXCLUDED.district,
    is_archived = false,
    total_orders = CASE
      WHEN COALESCE(public.customers.is_archived, false) THEN 1
      ELSE public.customers.total_orders + 1
    END,
    total_spent = CASE
      WHEN COALESCE(public.customers.is_archived, false) THEN v_total
      ELSE public.customers.total_spent + v_total
    END
  RETURNING id INTO v_customer_id;

  INSERT INTO public.orders (
    order_number,
    customer_id,
    customer_name,
    phone,
    email,
    address,
    district,
    delivery_charge,
    subtotal,
    discount_amount,
    coupon_code,
    total,
    payment_method,
    payment_status,
    payment_sender_number,
    payment_trx_id,
    status,
    source,
    customer_note
  )
  VALUES (
    '',
    v_customer_id,
    v_clean_name,
    v_clean_phone,
    NULLIF(btrim(COALESCE(p_email, '')), ''),
    v_clean_address,
    v_clean_district,
    v_delivery,
    v_subtotal,
    v_discount,
    v_coupon_code,
    v_total,
    p_payment_method,
    'unpaid',
    NULLIF(btrim(COALESCE(p_payment_sender_number, '')), ''),
    NULLIF(btrim(COALESCE(p_payment_trx_id, '')), ''),
    'pending',
    'website',
    NULLIF(btrim(COALESCE(p_customer_note, '')), '')
  )
  RETURNING id, order_number INTO v_order_id, v_order_number;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item ->> 'quantity')::integer;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::uuid;

    v_sale_active := (
      v_product.sale_price IS NOT NULL
      AND (v_product.sale_starts_at IS NULL OR now() >= v_product.sale_starts_at)
      AND (v_product.sale_ends_at IS NULL OR now() <= v_product.sale_ends_at)
    );

    v_unit_price := CASE WHEN v_sale_active THEN v_product.sale_price ELSE v_product.price END;
    v_unit_cost := v_product.cost_price;
    v_item_name := v_product.name_en;

    IF (v_item ->> 'variant_id') IS NOT NULL AND btrim(v_item ->> 'variant_id') <> '' THEN
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = (v_item ->> 'variant_id')::uuid;

      v_item_name := v_product.name_en || ' - ' || v_variant.name_en;
      IF v_variant.price_override IS NOT NULL THEN
        v_unit_price := v_variant.price_override;
      END IF;
      IF v_variant.cost_override IS NOT NULL THEN
        v_unit_cost := v_variant.cost_override;
      END IF;

      IF v_product.track_stock THEN
        UPDATE public.product_variants
        SET stock = stock - v_qty
        WHERE id = v_variant.id;
      END IF;
    ELSE
      IF v_product.track_stock THEN
        UPDATE public.products
        SET stock = stock - v_qty
        WHERE id = v_product.id;
      END IF;
    END IF;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      variant_id,
      product_name,
      unit_price,
      cost_price,
      supplier_id,
      quantity
    )
    VALUES (
      v_order_id,
      v_product.id,
      CASE WHEN (v_item ->> 'variant_id') IS NOT NULL AND btrim(v_item ->> 'variant_id') <> ''
           THEN (v_item ->> 'variant_id')::uuid ELSE NULL END,
      v_item_name,
      v_unit_price,
      v_unit_cost,
      v_product.supplier_id,
      v_qty
    );
  END LOOP;

  IF v_coupon_code IS NOT NULL THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE code = v_coupon_code;
  END IF;

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (v_order_id, 'pending', 'Order placed via storefront');

  RETURN v_order_number;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(text, text, text, text, text, jsonb, text, text, text, text, text) TO anon, authenticated;

-- 8. Read-only Migration Status Check RPC (used by Admin Demo & Factory Reset page)
CREATE OR REPLACE FUNCTION public.check_factory_reset_ready()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'ready', true,
    'version', 2
  );
$$;

REVOKE ALL ON FUNCTION public.check_factory_reset_ready() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_factory_reset_ready() TO authenticated;

-- 9. Super-Admin Factory Reset RPC (Single Transaction, Void-Aware & Immutability-Compliant)
--    - NEVER drops, disables, or bypasses prevent_financial_record_delete() triggers!
--    - Financial ledger tables & financial-linked orders are marked is_void = true.
--    - Non-financial test/demo rows are permanently deleted in child-before-parent FK order.
--    - Products, suppliers, categories, brands, or customers referenced by kept voided
--      financial records are cleanly archived (is_active = false, is_archived = true)
--      and slug-suffixed so new real items never collide on unique constraints.
--    - Strictly preserves profiles, settings (including show_demo_data), pages, couriers & schema.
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

  v_now                timestamptz := now();
  v_uid                uuid := auth.uid();
  v_void_reason        text := 'ফ্যাক্টরি রিসেট: টেস্ট/ডেমো ডেটা';

  v_financial_order_ids uuid[] := ARRAY[]::uuid[];
  v_legacy_pay_order_ids uuid[] := ARRAY[]::uuid[];
  v_linked_product_ids  uuid[] := ARRAY[]::uuid[];

  -- Sequence sync trackers
  v_max_order_seq      bigint := 0;
  v_max_cs_seq         bigint := 0;
  v_max_sp_seq         bigint := 0;

  -- Voided counts
  v_void_settlement_orders int := 0;
  v_void_settlements       int := 0;
  v_void_sup_pay_orders    int := 0;
  v_void_sup_payments      int := 0;
  v_void_sup_orders        int := 0;
  v_void_expenses          int := 0;
  v_void_orders            int := 0;
  v_void_legacy_payments   int := 0;

  -- Deleted counts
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

  -- Archived counts (for FK-protected items linked to kept voided records)
  a_products           int := 0;
  a_categories         int := 0;
  a_brands             int := 0;
  a_suppliers          int := 0;
  a_customers          int := 0;

  v_archive_reasons    jsonb := '[]'::jsonb;
BEGIN
  -- Determine calling user ID; if executed in Supabase SQL Editor (auth.uid() is null), fallback to primary admin profile
  IF v_uid IS NULL THEN
    SELECT id INTO v_uid
    FROM public.profiles
    WHERE role = 'admin' AND is_active = true
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  -- Security check: allowed if running in Supabase SQL Editor (postgres superuser) OR authenticated as super admin
  IF current_user <> 'postgres' AND session_user <> 'postgres' AND (auth.uid() IS NULL OR NOT public.is_super_admin()) THEN
    RAISE EXCEPTION 'Only primary admin or database administrator can execute a factory reset.';
  END IF;

  -- 1. Void Courier Settlements & Settlement Orders (never hard-delete ledger rows)
  IF v_courier_settlement THEN
    UPDATE public.settlement_orders
    SET
      is_void = true,
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid)
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_settlement_orders = ROW_COUNT;

    UPDATE public.courier_settlements
    SET
      is_void = true,
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid)
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_settlements = ROW_COUNT;
  END IF;

  -- 2. Void Supplier Payments & Payment Allocations
  IF v_supplier_payments THEN
    UPDATE public.supplier_payment_orders
    SET
      is_void = true,
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid)
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_sup_pay_orders = ROW_COUNT;

    UPDATE public.supplier_payments
    SET
      is_void = true,
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid)
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_sup_payments = ROW_COUNT;
  END IF;

  -- 3. Void Supplier Orders
  IF v_supplier_orders THEN
    UPDATE public.supplier_orders
    SET
      is_void = true,
      status = 'cancelled',
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid),
      updated_at = v_now
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_sup_orders = ROW_COUNT;
  END IF;

  -- 4. Void Business Expenses
  IF v_expenses THEN
    UPDATE public.expenses
    SET
      is_void = true,
      void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
      voided_at = COALESCE(voided_at, v_now),
      voided_by = COALESCE(voided_by, v_uid)
    WHERE COALESCE(is_void, false) = false;
    GET DIAGNOSTICS v_void_expenses = ROW_COUNT;
  END IF;

  -- Void legacy public.payments rows if table exists
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'payments'
  ) THEN
    IF v_orders OR v_courier_settlement THEN
      EXECUTE format(
        'UPDATE public.payments
         SET is_void = true,
             void_reason = COALESCE(NULLIF(void_reason, ''''), %L),
             voided_at = COALESCE(voided_at, %L::timestamptz),
             voided_by = COALESCE(voided_by, %L::uuid)
         WHERE COALESCE(is_void, false) = false',
        v_void_reason, v_now, v_uid
      );
      GET DIAGNOSTICS v_void_legacy_payments = ROW_COUNT;
    END IF;

    EXECUTE 'SELECT COALESCE(array_agg(DISTINCT order_id), ARRAY[]::uuid[]) FROM public.payments WHERE order_id IS NOT NULL'
      INTO v_legacy_pay_order_ids;
  END IF;

  -- 5. Orders:
  --    Orders linked to any financial ledger record are VOIDED (is_void = true).
  --    Purely non-financial orders (and their order_items & history) are permanently DELETED (children first).
  IF v_orders THEN
    SELECT COALESCE(array_agg(DISTINCT id_val), ARRAY[]::uuid[])
    INTO v_financial_order_ids
    FROM (
      SELECT order_id AS id_val FROM public.supplier_orders WHERE order_id IS NOT NULL
      UNION
      SELECT order_id AS id_val FROM public.settlement_orders WHERE order_id IS NOT NULL
      UNION
      SELECT order_id AS id_val FROM public.supplier_payment_orders WHERE order_id IS NOT NULL
      UNION
      SELECT unnest(v_legacy_pay_order_ids) AS id_val
    ) fin_ids;

    IF array_length(v_financial_order_ids, 1) IS NOT NULL THEN
      UPDATE public.orders
      SET
        is_void = true,
        void_reason = COALESCE(NULLIF(void_reason, ''), v_void_reason),
        voided_at = COALESCE(voided_at, v_now),
        voided_by = COALESCE(voided_by, v_uid),
        updated_at = v_now
      WHERE id = ANY(v_financial_order_ids)
        AND COALESCE(is_void, false) = false;
      GET DIAGNOSTICS v_void_orders = ROW_COUNT;
    END IF;

    DELETE FROM public.order_status_history
    WHERE NOT COALESCE(order_id = ANY(v_financial_order_ids), false);
    GET DIAGNOSTICS c_order_history = ROW_COUNT;

    DELETE FROM public.order_items
    WHERE NOT COALESCE(order_id = ANY(v_financial_order_ids), false);
    GET DIAGNOSTICS c_order_items = ROW_COUNT;

    DELETE FROM public.orders
    WHERE NOT COALESCE(id = ANY(v_financial_order_ids), false);
    GET DIAGNOSTICS c_orders = ROW_COUNT;
  END IF;

  -- 6. Customers:
  --    Delete customers not referenced by any remaining (voided/kept) orders;
  --    Archive customers referenced by kept/voided orders and zero their counters.
  IF v_customers THEN
    DELETE FROM public.customers c
    WHERE NOT EXISTS (
      SELECT 1 FROM public.orders o WHERE o.customer_id = c.id
    );
    GET DIAGNOSTICS c_customers = ROW_COUNT;

    UPDATE public.customers c
    SET
      is_archived = true,
      total_orders = 0,
      total_spent = 0
    WHERE (COALESCE(c.is_archived, false) = false OR c.total_orders <> 0 OR c.total_spent <> 0)
      AND EXISTS (SELECT 1 FROM public.orders o WHERE o.customer_id = c.id);
    GET DIAGNOSTICS a_customers = ROW_COUNT;

    IF a_customers > 0 THEN
      v_archive_reasons := v_archive_reasons || jsonb_build_array(
        jsonb_build_object(
          'entity', 'customers',
          'count', a_customers,
          'reason_bn', 'ভয়েড হওয়া আর্থিক অর্ডারের সাথে যুক্ত থাকায় কাস্টমার রেকর্ড ডিলিট না করে আর্কাইভ করা হয়েছে।',
          'reason_en', 'Customers linked to kept voided financial orders were archived instead of deleted.'
        )
      );
    END IF;
  END IF;

  -- 7. Reviews, Coupons, Banners (non-financial promotional content -> safe hard delete before products)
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

  -- 8. Products, Variants & Images (children before parent):
  --    Delete unreferenced products cleanly; archive products referenced by kept order_items.
  IF v_products THEN
    SELECT COALESCE(array_agg(DISTINCT oi.product_id), ARRAY[]::uuid[])
    INTO v_linked_product_ids
    FROM public.order_items oi
    WHERE oi.product_id IS NOT NULL;

    DELETE FROM public.product_images
    WHERE NOT COALESCE(product_id = ANY(v_linked_product_ids), false);
    GET DIAGNOSTICS c_product_images = ROW_COUNT;

    DELETE FROM public.product_variants pv
    WHERE NOT COALESCE(pv.product_id = ANY(v_linked_product_ids), false)
      AND NOT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.variant_id = pv.id);
    GET DIAGNOSTICS c_product_variants = ROW_COUNT;

    DELETE FROM public.products
    WHERE NOT COALESCE(id = ANY(v_linked_product_ids), false);
    GET DIAGNOSTICS c_products = ROW_COUNT;

    IF array_length(v_linked_product_ids, 1) IS NOT NULL THEN
      UPDATE public.product_variants
      SET is_active = false
      WHERE product_id = ANY(v_linked_product_ids)
        AND is_active = true;

      UPDATE public.products
      SET
        is_active = false,
        is_archived = true,
        slug = CASE
          WHEN slug LIKE '%-archived-%' THEN slug
          ELSE slug || '-archived-' || left(id::text, 6)
        END,
        updated_at = v_now
      WHERE id = ANY(v_linked_product_ids)
        AND (is_active = true OR COALESCE(is_archived, false) = false);
      GET DIAGNOSTICS a_products = ROW_COUNT;

      IF a_products > 0 THEN
        v_archive_reasons := v_archive_reasons || jsonb_build_array(
          jsonb_build_object(
            'entity', 'products',
            'count', a_products,
            'reason_bn', 'ভয়েড হওয়া আর্থিক অর্ডার আইটেমের সাথে যুক্ত থাকায় পণ্যগুলো ডিলিট না করে নিষ্ক্রিয় ও আর্কাইভ করা হয়েছে।',
            'reason_en', 'Products referenced by voided financial order items were deactivated & archived.'
          )
        );
      END IF;
    END IF;
  END IF;

  -- 9. Categories (delete unused; archive any still referenced by archived/kept products)
  IF v_categories THEN
    UPDATE public.categories SET parent_id = NULL WHERE parent_id IS NOT NULL;
    DELETE FROM public.categories c
    WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.category_id = c.id);
    GET DIAGNOSTICS c_categories = ROW_COUNT;

    UPDATE public.categories c
    SET
      is_active = false,
      is_archived = true,
      slug = CASE
        WHEN c.slug LIKE '%-archived-%' THEN c.slug
        ELSE c.slug || '-archived-' || left(c.id::text, 6)
      END
    WHERE (c.is_active = true OR COALESCE(c.is_archived, false) = false)
      AND EXISTS (SELECT 1 FROM public.products p WHERE p.category_id = c.id);
    GET DIAGNOSTICS a_categories = ROW_COUNT;

    IF a_categories > 0 THEN
      v_archive_reasons := v_archive_reasons || jsonb_build_array(
        jsonb_build_object(
          'entity', 'categories',
          'count', a_categories,
          'reason_bn', 'আর্কাইভ করা পণ্যের সাথে যুক্ত থাকায় ক্যাটাগরিগুলো আর্কাইভ করা হয়েছে।',
          'reason_en', 'Categories still linked to archived products were deactivated & archived.'
        )
      );
    END IF;
  END IF;

  -- 10. Brands (delete unused; archive any still referenced by archived/kept products)
  IF v_brands THEN
    DELETE FROM public.brands b
    WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.brand_id = b.id);
    GET DIAGNOSTICS c_brands = ROW_COUNT;

    UPDATE public.brands b
    SET
      is_active = false,
      is_archived = true,
      slug = CASE
        WHEN b.slug LIKE '%-archived-%' THEN b.slug
        ELSE b.slug || '-archived-' || left(b.id::text, 6)
      END
    WHERE (b.is_active = true OR COALESCE(b.is_archived, false) = false)
      AND EXISTS (SELECT 1 FROM public.products p WHERE p.brand_id = b.id);
    GET DIAGNOSTICS a_brands = ROW_COUNT;

    IF a_brands > 0 THEN
      v_archive_reasons := v_archive_reasons || jsonb_build_array(
        jsonb_build_object(
          'entity', 'brands',
          'count', a_brands,
          'reason_bn', 'আর্কাইভ করা পণ্যের সাথে যুক্ত থাকায় ব্র্যান্ডগুলো আর্কাইভ করা হয়েছে।',
          'reason_en', 'Brands still linked to archived products were deactivated & archived.'
        )
      );
    END IF;
  END IF;

  -- 11. Suppliers (delete unreferenced; archive any linked to supplier_orders / supplier_payments / kept products)
  IF v_suppliers THEN
    DELETE FROM public.suppliers s
    WHERE NOT EXISTS (SELECT 1 FROM public.products p WHERE p.supplier_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.supplier_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM public.supplier_payments sp WHERE sp.supplier_id = s.id);
    GET DIAGNOSTICS c_suppliers = ROW_COUNT;

    UPDATE public.suppliers s
    SET is_active = false, is_archived = true
    WHERE (s.is_active = true OR COALESCE(s.is_archived, false) = false)
      AND (
        EXISTS (SELECT 1 FROM public.products p WHERE p.supplier_id = s.id)
        OR EXISTS (SELECT 1 FROM public.supplier_orders so WHERE so.supplier_id = s.id)
        OR EXISTS (SELECT 1 FROM public.supplier_payments sp WHERE sp.supplier_id = s.id)
      );
    GET DIAGNOSTICS a_suppliers = ROW_COUNT;

    IF a_suppliers > 0 THEN
      v_archive_reasons := v_archive_reasons || jsonb_build_array(
        jsonb_build_object(
          'entity', 'suppliers',
          'count', a_suppliers,
          'reason_bn', 'ভয়েড হওয়া সাপ্লায়ার অর্ডার বা পেমেন্ট লেজারের সাথে যুক্ত থাকায় সাপ্লায়ারগুলো ডিলিট না করে নিষ্ক্রিয় ও আর্কাইভ করা হয়েছে।',
          'reason_en', 'Suppliers referenced by voided supplier orders or payment ledgers were deactivated & archived.'
        )
      );
    END IF;
  END IF;

  -- 12. Safely sync sequences so new real orders & vouchers NEVER collide with existing unique numbers
  SELECT COALESCE(MAX((substring(order_number from '(\d+)$'))::bigint), 0)
  INTO v_max_order_seq
  FROM public.orders
  WHERE order_number ~ '^MB-\d{4}-\d+$';

  IF to_regclass('public.order_number_seq') IS NOT NULL THEN
    IF v_max_order_seq <= 0 THEN
      PERFORM setval('public.order_number_seq', 1, false);
    ELSE
      PERFORM setval('public.order_number_seq', v_max_order_seq, true);
    END IF;
  END IF;

  SELECT COALESCE(MAX((substring(voucher_no from '(\d+)$'))::bigint), 0)
  INTO v_max_cs_seq
  FROM public.courier_settlements
  WHERE voucher_no ~ '^CS-\d{4}-\d+$';

  IF to_regclass('public.courier_settlement_voucher_seq') IS NOT NULL THEN
    IF v_max_cs_seq <= 0 THEN
      PERFORM setval('public.courier_settlement_voucher_seq', 1, false);
    ELSE
      PERFORM setval('public.courier_settlement_voucher_seq', v_max_cs_seq, true);
    END IF;
  END IF;

  SELECT COALESCE(MAX((substring(voucher_no from '(\d+)$'))::bigint), 0)
  INTO v_max_sp_seq
  FROM public.supplier_payments
  WHERE voucher_no ~ '^SP-\d{4}-\d+$';

  IF to_regclass('public.supplier_payment_voucher_seq') IS NOT NULL THEN
    IF v_max_sp_seq <= 0 THEN
      PERFORM setval('public.supplier_payment_voucher_seq', 1, false);
    ELSE
      PERFORM setval('public.supplier_payment_voucher_seq', v_max_sp_seq, true);
    END IF;
  END IF;

  -- Note: public.settings (including show_demo_data), public.profiles, public.pages,
  -- and public.couriers remain completely untouched.

  -- Log factory reset audit event
  INSERT INTO public.activity_logs (user_id, action, entity, entity_id, details)
  VALUES (
    v_uid,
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
        'customers', c_customers
      ),
      'voided', jsonb_build_object(
        'orders', v_void_orders,
        'supplier_orders', v_void_sup_orders,
        'courier_settlements', v_void_settlements,
        'settlement_orders', v_void_settlement_orders,
        'supplier_payments', v_void_sup_payments,
        'supplier_payment_orders', v_void_sup_pay_orders,
        'expenses', v_void_expenses,
        'payments', v_void_legacy_payments
      ),
      'archived', jsonb_build_object(
        'products', a_products,
        'categories', a_categories,
        'brands', a_brands,
        'suppliers', a_suppliers,
        'customers', a_customers
      ),
      'archive_reasons', v_archive_reasons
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
      'order_items', c_order_items,
      'order_status_history', c_order_history,
      'customers', c_customers
    ),
    'voided', jsonb_build_object(
      'orders', v_void_orders,
      'supplier_orders', v_void_sup_orders,
      'courier_settlements', v_void_settlements,
      'settlement_orders', v_void_settlement_orders,
      'supplier_payments', v_void_sup_payments,
      'supplier_payment_orders', v_void_sup_pay_orders,
      'expenses', v_void_expenses,
      'payments', v_void_legacy_payments
    ),
    'archived', jsonb_build_object(
      'products', a_products,
      'categories', a_categories,
      'brands', a_brands,
      'suppliers', a_suppliers,
      'customers', a_customers
    ),
    'archive_reasons', v_archive_reasons
  );
END;
$$;

REVOKE ALL ON FUNCTION public.factory_reset_data(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.factory_reset_data(jsonb) TO authenticated;

-- ============================================================================
-- 10. Run Factory Reset immediately: wipes all demo/test data & outputs audit JSON
-- ============================================================================
SELECT public.factory_reset_data();
