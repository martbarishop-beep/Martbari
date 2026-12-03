import { supabase } from './supabase';
import type { Brand, Category } from '../types';

export const PRODUCT_CARD_COLUMNS =
  'id, name_bn, name_en, slug, short_desc_bn, short_desc_en, price, sale_price, sale_starts_at, sale_ends_at, stock, low_stock_threshold, sku, brand_id, category_id, warranty_bn, warranty_en, is_active, is_featured, is_new, track_stock, estimated_delivery_days, created_at';

export const CATEGORY_SELECT_COLUMNS = '*';

export const BRAND_SELECT_COLUMNS = '*';

const CACHE_TTL_MS = 5 * 60 * 1000;
const CATEGORIES_STORAGE_KEY = 'martbari_categories_cache_v2';
const BRANDS_STORAGE_KEY = 'martbari_brands_cache_v2';
export const CATALOG_REV_STORAGE_KEY = 'martbari_catalog_rev';

interface CacheEnvelope<T> {
  timestamp: number;
  rev?: string;
  data: T[];
}

export function getCatalogRevision(): string {
  if (typeof window === 'undefined') return '0';
  try {
    return window.localStorage.getItem(CATALOG_REV_STORAGE_KEY) || '0';
  } catch {
    return '0';
  }
}

export function bumpCatalogRevision(): string {
  const next = String(Date.now());
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CATALOG_REV_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

let cachedCategories: Category[] | null = null;
let categoriesTimestamp = 0;
let cachedCategoriesRev = '0';
let categoriesInFlight: Promise<Category[]> | null = null;

let cachedBrands: Brand[] | null = null;
let brandsTimestamp = 0;
let cachedBrandsRev = '0';
let brandsInFlight: Promise<Brand[]> | null = null;

function readSessionCache<T>(key: string, currentRev: string): T[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || !Array.isArray(parsed.data)) return null;
    if ((parsed.rev || '0') !== currentRev) return null;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSessionCache<T>(key: string, data: T[], rev: string): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CacheEnvelope<T> = { timestamp: Date.now(), rev, data };
    window.sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getCachedActiveCategories(limit = 20): Promise<Category[]> {
  const now = Date.now();
  const currentRev = getCatalogRevision();
  if (
    cachedCategories &&
    cachedCategoriesRev === currentRev &&
    now - categoriesTimestamp < CACHE_TTL_MS
  ) {
    return cachedCategories.slice(0, limit);
  }

  const sessionData = readSessionCache<Category>(CATEGORIES_STORAGE_KEY, currentRev);
  if (sessionData) {
    cachedCategories = sessionData;
    cachedCategoriesRev = currentRev;
    categoriesTimestamp = now;
    return sessionData.slice(0, limit);
  }

  if (!supabase) return [];

  if (!categoriesInFlight) {
    categoriesInFlight = Promise.resolve(
      supabase
        .from('categories')
        .select(CATEGORY_SELECT_COLUMNS)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .limit(24)
        .then(({ data, error }) => {
          categoriesInFlight = null;
          if (!error && data) {
            const latestRev = getCatalogRevision();
            cachedCategories = (data as unknown as Category[]).filter((c) => !c.is_archived);
            cachedCategoriesRev = latestRev;
            categoriesTimestamp = Date.now();
            writeSessionCache(CATEGORIES_STORAGE_KEY, cachedCategories, latestRev);
            return cachedCategories;
          }
          return [];
        }),
    ).catch(() => {
      categoriesInFlight = null;
      return [];
    });
  }

  const all = await categoriesInFlight;
  return all.slice(0, limit);
}

export async function getCachedActiveBrands(): Promise<Brand[]> {
  const now = Date.now();
  const currentRev = getCatalogRevision();
  if (
    cachedBrands &&
    cachedBrandsRev === currentRev &&
    now - brandsTimestamp < CACHE_TTL_MS
  ) {
    return cachedBrands;
  }

  const sessionData = readSessionCache<Brand>(BRANDS_STORAGE_KEY, currentRev);
  if (sessionData) {
    cachedBrands = sessionData;
    cachedBrandsRev = currentRev;
    brandsTimestamp = now;
    return sessionData;
  }

  if (!supabase) return [];

  if (!brandsInFlight) {
    brandsInFlight = Promise.resolve(
      supabase
        .from('brands')
        .select(BRAND_SELECT_COLUMNS)
        .eq('is_active', true)
        .then(({ data, error }) => {
          brandsInFlight = null;
          if (!error && data) {
            const latestRev = getCatalogRevision();
            cachedBrands = (data as unknown as Brand[]).filter((b) => !b.is_archived);
            cachedBrandsRev = latestRev;
            brandsTimestamp = Date.now();
            writeSessionCache(BRANDS_STORAGE_KEY, cachedBrands, latestRev);
            return cachedBrands;
          }
          return [];
        }),
    ).catch(() => {
      brandsInFlight = null;
      return [];
    });
  }

  return brandsInFlight;
}

export function invalidateCategoryCache(): void {
  cachedCategories = null;
  categoriesTimestamp = 0;
  categoriesInFlight = null;
  cachedCategoriesRev = bumpCatalogRevision();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(CATEGORIES_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export function invalidateBrandCache(): void {
  cachedBrands = null;
  brandsTimestamp = 0;
  brandsInFlight = null;
  cachedBrandsRev = bumpCatalogRevision();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(BRANDS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}
