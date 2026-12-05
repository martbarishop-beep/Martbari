import { supabase } from './supabase';

const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1200;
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
  maxHeight?: number;
  targetMaxBytes?: number;
  initialQuality?: number;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: 'image/webp' | 'image/jpeg',
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to compress image to ${format}.`));
          return;
        }
        resolve(blob);
      },
      format,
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
 * Resizes an image file on the client side using HTML5 Canvas (max 1200px width/height)
 * and compresses it to WebP format (~80% quality, targeting ~200-250KB), with JPEG fallback.
 */
export async function compressImageToWebp(
  file: File,
  options: CompressOptions = {},
): Promise<CompressResult> {
  validateImageFile(file);

  const originalSize = file.size;
  const maxW = options.maxWidth ?? MAX_WIDTH;
  const maxH = options.maxHeight ?? MAX_HEIGHT;
  const targetMaxBytes = options.targetMaxBytes ?? 250 * 1024;
  const initialQuality = options.initialQuality ?? 0.82;

  try {
    const img = await loadImageFromFile(file);

    let width = img.width;
    let height = img.height;

    // Proportionally constrain dimensions to fit within maxWidth and maxHeight
    if (width > maxW || height > maxH) {
      const ratio = Math.min(maxW / width, maxH / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to initialize 2D canvas context.');
    }

    let bestBlob: Blob | null = null;
    let extension = 'webp';

    const qualitySteps = [initialQuality, 0.76, 0.68, 0.60, 0.50];

    // Attempt WebP first
    for (const q of qualitySteps) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      try {
        const blob = await canvasToBlob(canvas, 'image/webp', q);
        bestBlob = blob;
        extension = 'webp';
        if (blob.size <= targetMaxBytes) {
          break;
        }
      } catch {
        break;
      }
    }

    // Fallback to JPEG if WebP was unsupported or yielded empty blob
    if (!bestBlob || bestBlob.size === 0) {
      for (const q of [initialQuality, 0.75, 0.65]) {
        canvas.width = width;
        canvas.height = height;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const blob = await canvasToBlob(canvas, 'image/jpeg', q);
          bestBlob = blob;
          extension = 'jpg';
          if (blob.size <= targetMaxBytes) {
            break;
          }
        } catch {
          break;
        }
      }
    }

    if (!bestBlob || bestBlob.size === 0) {
      throw new Error('Image compression yielded empty blob.');
    }

    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'product';
    const uniqueSuffix = Math.random().toString(36).slice(2, 7);
    const fileName = `${cleanBase}_${Date.now()}_${uniqueSuffix}.${extension}`;

    return {
      blob: bestBlob,
      fileName,
      originalSize,
      compressedSize: bestBlob.size,
    };
  } catch (err) {
    console.warn('Image compression fallback triggered:', err);
    const isSvg =
      (file.type || '').toLowerCase() === 'image/svg+xml' || /\.svg$/i.test(file.name);
    if (isSvg) {
      throw new Error('Failed to convert SVG icon to WebP. Please try PNG or WebP.');
    }
    // Fallback to original file
    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'product';
    const ext = file.name.split('.').pop() || 'jpg';
    const uniqueSuffix = Math.random().toString(36).slice(2, 7);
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
 * Compresses an image (max ~1200px, WebP or JPEG) and uploads it to Supabase Storage,
 * returning the permanent public HTTPS URL. Never returns blob/base64.
 */
export async function uploadToStorage(
  file: File,
  bucket: 'product-images' | 'products' | 'site-assets' | 'category-images' | string = 'product-images',
  compressOptions?: CompressOptions,
  onProgress?: (info: UploadProgressInfo) => void,
): Promise<{ url: string; originalSize: number; compressedSize: number }> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  onProgress?.({ stage: 'validating', percent: 15 });
  validateImageFile(file);

  const isBanner = bucket === 'site-assets' || bucket === 'banners' || bucket === 'logos';
  const isCategory = bucket === 'categories' || bucket === 'category-images';

  const resolvedOptions: CompressOptions =
    compressOptions ??
    (isBanner
      ? { maxWidth: MAX_BANNER_WIDTH, maxHeight: 1080, targetMaxBytes: 350 * 1024, initialQuality: 0.85 }
      : { maxWidth: MAX_WIDTH, maxHeight: MAX_HEIGHT, targetMaxBytes: 250 * 1024, initialQuality: 0.82 });

  onProgress?.({ stage: 'compressing', percent: 45 });
  const { blob, fileName, originalSize, compressedSize } = await compressImageToWebp(file, resolvedOptions);

  onProgress?.({ stage: 'uploading', percent: 75 });
  const contentType = blob.type || 'image/webp';

  // Multi-bucket candidates with automatic fallback in case user's bucket is named 'products', 'product-images', or 'site-assets'
  const candidates: Array<{ bucket: string; path: string }> = isCategory
    ? [
        { bucket: 'category-images', path: fileName },
        { bucket: 'categories', path: fileName },
        { bucket: 'product-images', path: `categories/${fileName}` },
        { bucket: 'product-images', path: fileName },
        { bucket: 'site-assets', path: fileName },
      ]
    : isBanner
    ? [
        { bucket: 'site-assets', path: fileName },
        { bucket: 'product-images', path: `site-assets/${fileName}` },
        { bucket: 'product-images', path: fileName },
        { bucket: 'banners', path: fileName },
        { bucket: 'products', path: fileName },
      ]
    : [
        { bucket: 'product-images', path: fileName },
        { bucket: 'products', path: fileName },
        { bucket: 'site-assets', path: fileName },
      ];

  let lastErrorMessage = 'Storage upload failed.';
  for (const target of candidates) {
    try {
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
        const publicUrl = publicData?.publicUrl;

        if (publicUrl && (publicUrl.startsWith('https://') || publicUrl.startsWith('http://'))) {
          return {
            url: publicUrl,
            originalSize,
            compressedSize,
          };
        }
      }

      if (error) {
        lastErrorMessage = error.message;
      }
    } catch (uploadErr) {
      lastErrorMessage = uploadErr instanceof Error ? uploadErr.message : lastErrorMessage;
    }
  }

  // Provide human-friendly, actionable diagnostic error messages in Bengali
  const lowerMsg = (lastErrorMessage || '').toLowerCase();
  let friendlyMsg = lastErrorMessage;
  if (lowerMsg.includes('row-level security') || lowerMsg.includes('violates') || lowerMsg.includes('policy')) {
    friendlyMsg = `স্টোরেজে আপলোড করার অনুমতি নেই (403 RLS Policy)। Supabase Dashboard -> Storage -> Policies-এ গিয়ে ${bucket} বাকেটে INSERT পলিসি যোগ করুন।`;
  } else if (lowerMsg.includes('bucket not found') || lowerMsg.includes('not found')) {
    friendlyMsg = `Supabase Storage-এ '${bucket}' বা 'product-images' বাকেট তৈরি করা নেই (404 Not Found)। ড্যাশবোর্ডে গিয়ে New Bucket তৈরি করে Public করুন।`;
  } else if (lowerMsg.includes('payload too large') || lowerMsg.includes('entity too large')) {
    friendlyMsg = 'ছবির আকার অনেক বেশি। অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।';
  } else if (lowerMsg.includes('jwt') || lowerMsg.includes('unauthorized')) {
    friendlyMsg = 'লগইন সেশনের মেয়াদ শেষ। অনুগ্রহ করে পুনরায় লগইন করুন।';
  }

  throw new Error(friendlyMsg);
}
