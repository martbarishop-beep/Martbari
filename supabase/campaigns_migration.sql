-- ============================================================================
-- MartBari — Special Campaigns & Linked Products Complete Migration
-- Safe & idempotent: can be executed multiple times in Supabase SQL Editor.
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

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

-- 1. Create public.campaigns table (exact columns used by Admin & Storefront)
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

-- Ensure is_demo exists even if campaigns table was created earlier without it
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

-- 2. Create public.campaign_products junction table
CREATE TABLE IF NOT EXISTS public.campaign_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, product_id)
);

-- 3. Ensure schedule sanity constraint (ends_at after starts_at when both set)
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

-- 4. Performance indexes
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

-- 5. Keep updated_at automatically synced on update
DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_products ENABLE ROW LEVEL SECURITY;

-- 7. Table Privileges (RLS restricts public SELECT & admin writes)
REVOKE INSERT, UPDATE, DELETE ON public.campaigns, public.campaign_products FROM anon;
GRANT SELECT ON public.campaigns TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;

GRANT SELECT ON public.campaign_products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_products TO authenticated;

-- 8. Security-definer helper for child-table RLS product visibility check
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

-- 9. RLS Policies for public.campaigns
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

-- 10. RLS Policies for public.campaign_products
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

-- 11. Ensure Storage buckets & policies for campaign banner WebP uploads (site-assets + fallback)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('site-assets', 'site-assets', true),
  ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

UPDATE storage.buckets
SET public = true
WHERE id = 'products'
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

-- 12. Reload PostgREST schema cache so API detects new tables immediately
NOTIFY pgrst, 'reload schema';
