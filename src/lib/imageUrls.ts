import { supabase } from './supabase';

export const CARD_RESPONSIVE_WIDTHS = [320, 480, 800] as const;

export const CARD_IMAGE_SIZES =
  '(max-width: 639px) 48vw, (max-width: 1023px) 30vw, 240px';

export interface ResponsiveCardSources {
  src: string;
  avifSrcSet?: string;
  webpSrcSet?: string;
  sizes: string;
}

const SUPABASE_TRANSFORM_ENABLED =
  import.meta.env.VITE_SUPABASE_IMAGE_TRANSFORM === 'true';

export function isTransientImageUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim().toLowerCase();
  return trimmed.startsWith('blob:') || trimmed.startsWith('data:');
}

export function resolvePublicImageUrl(
  rawUrl?: string | null,
  defaultBucket: 'category-images' | 'product-images' | 'products' | 'site-assets' = 'category-images',
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || isTransientImageUrl(trimmed) || trimmed.startsWith('/src/')) {
    return '';
  }

  // Normalize any Supabase Storage URL (signed, authenticated, render/image, or relative)
  // into a permanent /storage/v1/object/public/<bucket>/<path> URL
  const supabaseStorageMatch = trimmed.match(
    /^(https?:\/\/[^/?#]+)?\/storage\/v1\/(object|render\/image)\/(sign|authenticated|public)\/([^/?#]+)\/([^?#]+?)(?:\?.*)?$/i,
  );
  if (supabaseStorageMatch) {
    const origin = supabaseStorageMatch[1];
    const kind = supabaseStorageMatch[2].toLowerCase();
    const visibility = supabaseStorageMatch[3].toLowerCase();
    const bucket = supabaseStorageMatch[4];
    const objectPath = supabaseStorageMatch[5];

    if (visibility !== 'public' || kind === 'render/image' || !origin) {
      if (origin) {
        return `${origin}/storage/v1/object/public/${bucket}/${objectPath}`;
      }
      if (supabase) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
        if (data?.publicUrl) return data.publicUrl;
      }
      return `/storage/v1/object/public/${bucket}/${objectPath}`;
    }

    return trimmed;
  }

  if (
    /^https?:\/\//i.test(trimmed) ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  // Resolve bare Supabase Storage paths like "product-images/foo.webp" or "foo.webp"
  if (supabase) {
    const cleanPath = trimmed.replace(/^\/+/, '');
    const bucketMatch = cleanPath.match(/^(category-images|categories|product-images|products|site-assets)\/(.+)$/);
    const bucket = bucketMatch ? bucketMatch[1] : defaultBucket;
    const objectPath = bucketMatch ? bucketMatch[2] : cleanPath;
    if (objectPath) {
      const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
      if (data?.publicUrl) return data.publicUrl;
    }
  }

  return '';
}

export function sanitizePersistedImageUrl(
  rawUrl?: string | null,
  defaultBucket: 'category-images' | 'product-images' | 'products' | 'site-assets' = 'product-images',
): string | null {
  const resolved = resolvePublicImageUrl(rawUrl, defaultBucket);
  return resolved ? resolved : null;
}

function qualityForCardWidth(width: number): number {
  if (width <= 320) return 68;
  if (width <= 480) return 72;
  return 75;
}

function buildUnsplashCardUrl(rawUrl: string, width: number, format: 'avif' | 'webp'): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('auto', 'format');
    parsed.searchParams.set('fit', 'crop');
    parsed.searchParams.set('w', String(width));
    parsed.searchParams.set(
      'q',
      String(format === 'avif' ? Math.max(58, qualityForCardWidth(width) - 6) : qualityForCardWidth(width)),
    );
    parsed.searchParams.set('fm', format);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function buildPexelsCardUrl(rawUrl: string, width: number): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('auto', 'compress');
    parsed.searchParams.set('cs', 'tinysrgb');
    parsed.searchParams.set('fit', 'crop');
    parsed.searchParams.set('w', String(width));
    parsed.searchParams.set('fm', 'webp');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function buildSupabaseCardUrl(rawUrl: string, width: number): string {
  try {
    const parsed = new URL(rawUrl);
    const objectPrefix = '/storage/v1/object/public/';
    if (!parsed.pathname.includes(objectPrefix)) return rawUrl;
    parsed.pathname = parsed.pathname.replace(objectPrefix, '/storage/v1/render/image/public/');
    parsed.searchParams.set('width', String(width));
    parsed.searchParams.set('quality', String(qualityForCardWidth(width)));
    parsed.searchParams.set('resize', 'cover');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function buildResponsiveCardSources(
  rawUrl?: string | null,
  customSizes?: string,
  defaultBucket: 'category-images' | 'product-images' | 'products' | 'site-assets' = 'category-images',
): ResponsiveCardSources {
  const sizes = customSizes || CARD_IMAGE_SIZES;
  const resolved = resolvePublicImageUrl(rawUrl, defaultBucket);

  if (!resolved) {
    return { src: '', sizes };
  }

  const lower = resolved.toLowerCase();

  if (lower.includes('images.unsplash.com') || lower.includes('plus.unsplash.com')) {
    const avifSrcSet = CARD_RESPONSIVE_WIDTHS.map(
      (w) => `${buildUnsplashCardUrl(resolved, w, 'avif')} ${w}w`,
    ).join(', ');
    const webpSrcSet = CARD_RESPONSIVE_WIDTHS.map(
      (w) => `${buildUnsplashCardUrl(resolved, w, 'webp')} ${w}w`,
    ).join(', ');

    return {
      src: buildUnsplashCardUrl(resolved, 480, 'webp'),
      avifSrcSet,
      webpSrcSet,
      sizes,
    };
  }

  if (lower.includes('images.pexels.com')) {
    const webpSrcSet = CARD_RESPONSIVE_WIDTHS.map(
      (w) => `${buildPexelsCardUrl(resolved, w)} ${w}w`,
    ).join(', ');

    return {
      src: buildPexelsCardUrl(resolved, 480),
      webpSrcSet,
      sizes,
    };
  }

  if (
    SUPABASE_TRANSFORM_ENABLED &&
    lower.includes('.supabase.co/storage/v1/object/public/')
  ) {
    const webpSrcSet = CARD_RESPONSIVE_WIDTHS.map(
      (w) => `${buildSupabaseCardUrl(resolved, w)} ${w}w`,
    ).join(', ');

    return {
      src: buildSupabaseCardUrl(resolved, 480),
      webpSrcSet,
      sizes,
    };
  }

  return { src: resolved, sizes };
}
