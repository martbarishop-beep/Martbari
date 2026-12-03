import { supabase } from './supabase';

const MAX_WIDTH = 1200;
const MAX_BANNER_WIDTH = 1920;
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25MB input limit

export interface CompressResult {
  blob: Blob;
  fileName: string;
  originalSize: number;
  compressedSize: number;
}

export interface CompressOptions {
  maxWidth?: number;
  targetMaxBytes?: number;
  initialQuality?: number;
}

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress image to WebP.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality,
    );
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to parse image for compression.'));
      img.onload = () => resolve(img);
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
]);
const ALLOWED_EXT_REGEX = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

export interface UploadProgressInfo {
  stage: 'validating' | 'compressing' | 'uploading' | 'done';
  percent: number;
}

export function validateImageFile(file: File): void {
  const mime = (file.type || '').toLowerCase();
  const isAllowedType = mime ? ALLOWED_MIME_TYPES.has(mime) : ALLOWED_EXT_REGEX.test(file.name);
  if (!isAllowedType) {
    throw new Error('Only PNG, JPG, WebP, GIF, AVIF, and SVG image files are allowed.');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Image size exceeds the 25MB limit.');
  }
}

/**
 * Resizes an image file on the client side using HTML5 Canvas and compresses it
 * to WebP format (~80% quality, targeting 200KB-300KB), with fallback.
 */
export async function compressImageToWebp(
  file: File,
  options: CompressOptions = {},
): Promise<CompressResult> {
  validateImageFile(file);

  const originalSize = file.size;
  const maxWidth = options.maxWidth ?? MAX_WIDTH;
  const targetMaxBytes = options.targetMaxBytes ?? 250 * 1024;
  const initialQuality = options.initialQuality ?? 0.82;

  try {
    const img = await loadImageFromFile(file);

    let width = img.width;
    let height = img.height;

    if (width > maxWidth) {
      height = Math.round((height * maxWidth) / width);
      width = maxWidth;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to initialize 2D canvas context.');
    }

    let bestBlob: Blob | null = null;
    let currentWidth = width;
    let currentHeight = height;

    const qualitySteps = [initialQuality, 0.76, 0.68, 0.60, 0.50];
    for (const q of qualitySteps) {
      canvas.width = currentWidth;
      canvas.height = currentHeight;
      ctx.clearRect(0, 0, currentWidth, currentHeight);
      ctx.drawImage(img, 0, 0, currentWidth, currentHeight);
      const blob = await canvasToWebpBlob(canvas, q);
      bestBlob = blob;
      if (blob.size <= targetMaxBytes) {
        break;
      }
    }

    if (!bestBlob) {
      throw new Error('Conversion yielded empty blob.');
    }

    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'img';
    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const fileName = `${cleanBase}_${Date.now()}_${uniqueSuffix}.webp`;

    return {
      blob: bestBlob,
      fileName,
      originalSize,
      compressedSize: bestBlob.size,
    };
  } catch (err) {
    console.warn('WebP compression fallback triggered:', err);
    const isSvg =
      (file.type || '').toLowerCase() === 'image/svg+xml' || /\.svg$/i.test(file.name);
    if (isSvg) {
      throw new Error('Failed to convert SVG icon to WebP. Please try PNG or WebP.');
    }
    // Fallback to original raster file
    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'img';
    const ext = file.name.split('.').pop() || 'jpg';
    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const fileName = `${cleanBase}_${Date.now()}_${uniqueSuffix}.${ext}`;
    return {
      blob: file,
      fileName,
      originalSize,
      compressedSize: file.size,
    };
  }
}

/**
 * Compresses an image and uploads it to a public Supabase Storage bucket
 */
export async function uploadToStorage(
  file: File,
  bucket: 'product-images' | 'site-assets' | 'category-images' | string = 'product-images',
  compressOptions?: CompressOptions,
  onProgress?: (info: UploadProgressInfo) => void,
): Promise<{ url: string; originalSize: number; compressedSize: number }> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  onProgress?.({ stage: 'validating', percent: 15 });
  validateImageFile(file);

  const resolvedBucket =
    bucket === 'categories' || bucket === 'category-images'
      ? 'category-images'
      : bucket === 'site-assets' || bucket === 'banners' || bucket === 'logos'
      ? 'site-assets'
      : 'product-images';

  const resolvedOptions: CompressOptions =
    compressOptions ??
    (resolvedBucket === 'site-assets'
      ? { maxWidth: MAX_BANNER_WIDTH, targetMaxBytes: 350 * 1024, initialQuality: 0.85 }
      : { maxWidth: MAX_WIDTH, targetMaxBytes: 250 * 1024, initialQuality: 0.82 });

  onProgress?.({ stage: 'compressing', percent: 45 });
  const { blob, fileName, originalSize, compressedSize } = await compressImageToWebp(file, resolvedOptions);

  onProgress?.({ stage: 'uploading', percent: 78 });
  const contentType = blob.type || 'image/webp';

  const candidates: Array<{ bucket: string; path: string }> =
    resolvedBucket === 'category-images'
      ? [
          { bucket: 'category-images', path: fileName },
          { bucket: 'site-assets', path: `categories/${fileName}` },
          { bucket: 'product-images', path: `categories/${fileName}` },
        ]
      : resolvedBucket === 'site-assets'
      ? [
          { bucket: 'site-assets', path: fileName },
          { bucket: 'product-images', path: `site-assets/${fileName}` },
        ]
      : [{ bucket: resolvedBucket, path: fileName }];

  let lastErrorMessage = 'Storage upload failed.';
  for (const target of candidates) {
    const { data, error } = await supabase.storage
      .from(target.bucket)
      .upload(target.path, blob, {
        contentType,
        cacheControl: '31536000',
        upsert: true,
      });

    if (!error && data) {
      onProgress?.({ stage: 'done', percent: 100 });
      const { data: publicData } = supabase.storage.from(target.bucket).getPublicUrl(data.path);
      return {
        url: publicData.publicUrl,
        originalSize,
        compressedSize,
      };
    }

    lastErrorMessage = error?.message ?? lastErrorMessage;
  }

  throw new Error(lastErrorMessage);
}
