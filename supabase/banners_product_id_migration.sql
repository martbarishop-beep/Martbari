-- ============================================================================
-- MartBari — Idempotent Migration: Ensure product_id & Hero Columns on banners
-- ============================================================================
-- Run this script once in the Supabase SQL Editor to add `product_id` (and any
-- missing hero banner columns) to `public.banners` and reload the schema cache.
-- ============================================================================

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

CREATE INDEX IF NOT EXISTS idx_banners_product_id
  ON public.banners (product_id)
  WHERE product_id IS NOT NULL;

-- Reload Supabase PostgREST schema cache so the new column is immediately visible
NOTIFY pgrst, 'reload schema';
