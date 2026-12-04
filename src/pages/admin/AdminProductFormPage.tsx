import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Trash2,
  Copy,
  Plus,
  AlertTriangle,
  ExternalLink,
  Layers,
  Sparkles,
  Info,
  DollarSign,
  Package,
  Truck,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { insertOrUpdateWithOptionalIsDemo, isMissingColumnError } from '../../lib/demoIsolation';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { BilingualField } from '../../components/admin/BilingualField';
import { SimpleRichTextEditor } from '../../components/admin/SimpleRichTextEditor';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import {
  AdminFieldError,
  AdminFieldLabel,
  AdminFieldWrapper,
  InfoTipButton,
} from '../../components/admin/AdminFieldHint';
import { ProductImageGuideButton } from '../../components/admin/ProductImageGuideModal';
import { QuickGuideBanner } from '../../components/admin/QuickGuideBanner';
import { AdminDateTimeInput } from '../../components/admin/AdminDateTimeInput';
import { AdminDateTimePreview } from '../../components/admin/AdminDateInput';
import { sanitizePersistedImageUrl } from '../../lib/imageUrls';
import { clearHomeCache } from '../HomePage';
import {
  Product,
  Category,
  Brand,
  Supplier,
  ProductImage,
  ProductVariant,
  ProductSpecification,
} from '../../types/database';

function deriveCodePrefix(text: string | null | undefined, fallback = ''): string {
  if (!text) return fallback;
  const words = text
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }
  const clean = words[0].toUpperCase();
  if (clean.length <= 3) return clean;
  // Take first letter + first consonant/mid char for crisp 2-char prefix
  const consonants = clean.slice(1).replace(/[AEIOU0-9]/g, '');
  return (clean[0] + (consonants[0] || clean[1] || '')).slice(0, 3);
}

function buildNextUniqueSku(
  category: Category | undefined,
  brand: Brand | undefined,
  usedSkusUpper: Set<string>,
): string {
  const catCode = deriveCodePrefix(category?.name_en || category?.slug, 'PR');
  const brandCode = brand ? deriveCodePrefix(brand.name || brand.slug, '') : '';
  const prefix = brandCode ? `MB-${catCode}-${brandCode}` : `MB-${catCode}`;

  const escPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const seqRegex = new RegExp(`^${escPrefix}-(\\d+)$`);
  let maxSeq = 0;

  usedSkusUpper.forEach((existing) => {
    const m = existing.match(seqRegex);
    if (m?.[1]) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
  });

  let seq = maxSeq + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (usedSkusUpper.has(candidate.toUpperCase())) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

function buildVariantSku(
  baseSku: string,
  variantNameEn: string,
  idx: number,
  usedSkusUpper: Set<string>,
): string {
  const root = baseSku.trim().toUpperCase() || 'MB-ITEM';
  const vCode = deriveCodePrefix(variantNameEn, '');
  let suffix = vCode || `V${idx + 1}`;
  let candidate = `${root}-${suffix}`;
  let counter = idx + 1;
  while (usedSkusUpper.has(candidate.toUpperCase())) {
    counter += 1;
    candidate = vCode ? `${root}-${vCode}${counter}` : `${root}-V${counter}`;
  }
  return candidate;
}

function parseYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (['shorts', 'embed', 'live', 'v'].includes(parts[0] || '')) {
          candidate = parts[1] || '';
        }
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

function toLocalDateTimeInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const AdminProductFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id && id !== 'new');
  const { user } = useAdminAuth();
  const { showToast } = useToast();
  const { at, tAdminField, formatAdminPrice } = useAdminLanguage();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  // Form State
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDescBn, setShortDescBn] = useState('');
  const [shortDescEn, setShortDescEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descLangTab, setDescLangTab] = useState<'bn' | 'en'>('en');

  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');

  // Pricing
  const [price, setPrice] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number | null>(null);
  const [saleStartsAt, setSaleStartsAt] = useState('');
  const [saleEndsAt, setSaleEndsAt] = useState('');
  const [costPrice, setCostPrice] = useState<number>(0);

  // Inventory & SKU
  const [sku, setSku] = useState('');
  const [skuMode, setSkuMode] = useState<'auto' | 'manual'>('auto');
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(isEditMode);
  const [skuError, setSkuError] = useState<string | null>(null);
  const [existingSkusUpper, setExistingSkusUpper] = useState<Set<string>>(new Set());
  const [barcode, setBarcode] = useState('');
  const [stock, setStock] = useState<number>(10);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(5);
  const [trackStock, setTrackStock] = useState(true);

  // Dropshipping
  const [supplierId, setSupplierId] = useState('');
  const [supplierSku, setSupplierSku] = useState('');
  const [supplierProductUrl, setSupplierProductUrl] = useState('');
  const [supplierPrice, setSupplierPrice] = useState<number | null>(null);
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState<number>(3);

  // Video
  const [videoUrl, setVideoUrl] = useState('');
  const [videoError, setVideoError] = useState<string | undefined>(undefined);

  // Images
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [mainImagesUploading, setMainImagesUploading] = useState(false);
  const [uploadingVariantKeys, setUploadingVariantKeys] = useState<Set<number>>(new Set());

  // Variants
  const [variants, setVariants] = useState<
    Array<{
      id?: string;
      name_en: string;
      name_bn: string;
      sku: string;
      skuMode: 'auto' | 'manual';
      price_override: number | null;
      cost_override: number | null;
      stock: number;
      image_url: string | null;
      image_urls: string[];
    }>
  >([]);
  const [loadedVariantIds, setLoadedVariantIds] = useState<string[]>([]);

  // Specifications
  const [specifications, setSpecifications] = useState<ProductSpecification[]>([]);

  // Warranty
  const [warrantyBn, setWarrantyBn] = useState('');
  const [warrantyEn, setWarrantyEn] = useState('');

  // SEO
  const [seoTitleBn, setSeoTitleBn] = useState('');
  const [seoTitleEn, setSeoTitleEn] = useState('');
  const [seoDescBn, setSeoDescBn] = useState('');
  const [seoDescEn, setSeoDescEn] = useState('');

  // Visibility Flags
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNew, setIsNew] = useState(true);

  // Delete Dialog
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Field-level inline validation errors
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    price?: string;
    sku?: string;
  }>({});

  // Auto-generate slug from English title if new
  const handleNameEnChange = (val: string) => {
    setNameEn(val);
    if (val.trim()) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (!isEditMode && !slug) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      setSlug(generated);
    }
  };

  // Live margin calculation
  const marginAmt = price - (costPrice || 0);
  const marginPct = price > 0 ? ((marginAmt / price) * 100).toFixed(1) : '0';
  const isBelowCost = costPrice > 0 && price <= costPrice;

  // Collect all used SKUs (DB + current form variants)
  const getCombinedUsedSkus = (excludeVariantIdx?: number): Set<string> => {
    const combined = new Set<string>(existingSkusUpper);
    if (excludeVariantIdx !== undefined && sku.trim()) {
      combined.add(sku.trim().toUpperCase());
    }
    variants.forEach((v, idx) => {
      if (idx !== excludeVariantIdx && v.sku.trim()) {
        combined.add(v.sku.trim().toUpperCase());
      }
    });
    return combined;
  };

  const regenerateMainSku = (
    catIdOverride?: string,
    brandIdOverride?: string,
    knownSkusOverride?: Set<string>,
  ) => {
    const effectiveCatId = catIdOverride !== undefined ? catIdOverride : categoryId;
    const effectiveBrandId = brandIdOverride !== undefined ? brandIdOverride : brandId;
    const cat = categories.find((c) => c.id === effectiveCatId);
    const brand = brands.find((b) => b.id === effectiveBrandId);
    const used = knownSkusOverride ? new Set<string>(existingSkusUpper) : getCombinedUsedSkus();
    if (knownSkusOverride) {
      knownSkusOverride.forEach((s) => used.add(s));
    }
    const nextSku = buildNextUniqueSku(cat, brand, used);
    setSku(nextSku);
    setSkuError(null);
    return nextSku;
  };

  // Load initial dropdowns, existing SKUs & product if edit mode
  useEffect(() => {
    const init = async () => {
      if (!supabase) return;
      try {
        const [cRes, bRes, sRes, prodSkuRes, varSkuRes] = await Promise.all([
          supabase.from('categories').select('*').order('name_en'),
          supabase.from('brands').select('*').order('name'),
          supabase.from('suppliers').select('*').order('name'),
          supabase.from('products').select('id, sku'),
          supabase.from('product_variants').select('product_id, sku'),
        ]);
        const loadedCats = ((cRes.data || []) as Category[]).filter((c) => !c.is_archived);
        const loadedBrands = ((bRes.data || []) as Brand[]).filter((b) => !b.is_archived);
        const loadedSuppliers = ((sRes.data || []) as Supplier[]).filter((s) => !s.is_archived);
        setCategories(loadedCats);
        setBrands(loadedBrands);
        setSuppliers(loadedSuppliers);

        const used = new Set<string>();
        (prodSkuRes.data || []).forEach((row: { id: string; sku: string | null }) => {
          if (row.sku && (!isEditMode || row.id !== id)) {
            used.add(row.sku.trim().toUpperCase());
          }
        });
        (varSkuRes.data || []).forEach((row: { product_id: string; sku: string | null }) => {
          if (row.sku && (!isEditMode || row.product_id !== id)) {
            used.add(row.sku.trim().toUpperCase());
          }
        });
        setExistingSkusUpper(used);

        if (isEditMode && id) {
          const { data: prod, error: pErr } = await supabase
            .from('products')
            .select('*')
            .eq('id', id)
            .single();

          if (pErr) throw pErr;
          if (prod) {
            const p = prod as Product & { video_url?: string | null };
            setNameBn(p.name_bn || '');
            setNameEn(p.name_en || '');
            setSlug(p.slug || '');
            setShortDescBn(p.short_desc_bn || '');
            setShortDescEn(p.short_desc_en || '');
            setDescBn(p.description_bn || '');
            setDescEn(p.description_en || '');
            setCategoryId(p.category_id || '');
            setBrandId(p.brand_id || '');
            setPrice(p.price ?? 0);
            setSalePrice(p.sale_price ?? null);
            setSaleStartsAt(toLocalDateTimeInputValue(p.sale_starts_at));
            setSaleEndsAt(toLocalDateTimeInputValue(p.sale_ends_at));
            setCostPrice(p.cost_price ?? 0);
            setSku(p.sku || '');
            setSkuManuallyEdited(true);
            setBarcode(p.barcode || '');
            setStock(p.stock ?? 0);
            setLowStockThreshold(p.low_stock_threshold ?? 5);
            setTrackStock(p.track_stock ?? true);
            setSupplierId(p.supplier_id || '');
            setSupplierSku(p.supplier_sku || '');
            setSupplierProductUrl(p.supplier_product_url || '');
            setSupplierPrice(p.supplier_price ?? null);
            setEstimatedDeliveryDays(p.estimated_delivery_days ?? 3);
            setWarrantyBn(p.warranty_bn || '');
            setWarrantyEn(p.warranty_en || '');
            setSeoTitleBn(p.seo_title_bn || '');
            setSeoTitleEn(p.seo_title_en || '');
            setSeoDescBn(p.seo_desc_bn || '');
            setSeoDescEn(p.seo_desc_en || '');
            setIsActive(p.is_active ?? true);
            setIsFeatured(p.is_featured ?? false);
            setIsNew(p.is_new ?? false);
            setVideoUrl(p.video_url || '');
            setSpecifications(p.specifications || []);

            // Fetch images
            const { data: imgData } = await supabase
              .from('product_images')
              .select('image_url')
              .eq('product_id', id)
              .order('sort_order', { ascending: true });
            if (imgData) {
              setUploadedImages(imgData.map((im) => im.image_url));
            }

            // Fetch variants
            const { data: varData } = await supabase
              .from('product_variants')
              .select('*')
              .eq('product_id', id);
            if (varData) {
              setLoadedVariantIds(varData.map((v: ProductVariant) => v.id));
              setVariants(
                varData.map((v: ProductVariant) => {
                  const imgs =
                    Array.isArray(v.image_urls) && v.image_urls.length > 0
                      ? v.image_urls.filter(Boolean)
                      : v.image_url
                      ? [v.image_url]
                      : [];
                  return {
                    id: v.id,
                    name_en: v.name_en,
                    name_bn: v.name_bn,
                    sku: v.sku || '',
                    skuMode: 'auto',
                    price_override: v.price_override,
                    cost_override: v.cost_override,
                    stock: v.stock,
                    image_url: imgs[0] ?? v.image_url ?? null,
                    image_urls: imgs,
                  };
                }),
              );
            }
          }
        } else {
          // New product in Auto SKU mode: populate initial unique SKU cleanly
          const initialSku = buildNextUniqueSku(undefined, undefined, used);
          setSku((prev) => prev || initialSku);
        }
      } catch (err: unknown) {
        showToast({
          type: 'error',
          title: 'Failed to load product details',
          description: (err as Error)?.message,
        });
      } finally {
        setLoading(false);
      }
    };

    void init();
  }, [id, isEditMode]);

  // Handle Specifications change
  const addSpecRow = () => {
    setSpecifications((prev) => [
      ...prev,
      { key_en: '', key_bn: '', value_en: '', value_bn: '' },
    ]);
  };

  const removeSpecRow = (idx: number) => {
    setSpecifications((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateSpecRow = (idx: number, field: keyof ProductSpecification, val: string) => {
    setSpecifications((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)),
    );
  };

  // Handle Variants
  const addVariantRow = () => {
    setVariants((prev) => {
      const used = new Set<string>(existingSkusUpper);
      if (sku.trim()) used.add(sku.trim().toUpperCase());
      prev.forEach((v) => {
        if (v.sku.trim()) used.add(v.sku.trim().toUpperCase());
      });
      const generatedVariantSku = buildVariantSku(sku, '', prev.length, used);
      return [
        ...prev,
        {
          name_en: '',
          name_bn: '',
          sku: generatedVariantSku,
          skuMode: 'auto',
          price_override: null,
          cost_override: null,
          stock: 5,
          image_url: null,
          image_urls: [],
        },
      ];
    });
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVariantRow = (idx: number, field: string, val: any) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)),
    );
  };

  const regenerateVariantSku = (idx: number) => {
    setVariants((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const used = getCombinedUsedSkus(idx);
        const nextSku = buildVariantSku(sku, row.name_en, idx, used);
        return { ...row, sku: nextSku };
      }),
    );
    setSkuError(null);
  };

  // Form Submission
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (mainImagesUploading || uploadingVariantKeys.size > 0) {
      showToast({
        type: 'warning',
        title: at('uploader.stageUploading'),
        description:
          'অনুগ্রহ করে ছবি আপলোড শেষ হওয়া পর্যন্ত একটু অপেক্ষা করুন।',
      });
      return;
    }
    setSkuError(null);
    setFieldErrors({});

    const trimmedSku = sku.trim();
    const trimmedVideoUrl = videoUrl.trim();
    const nextFieldErrors: { name?: string; price?: string; sku?: string } = {};
    if (!nameEn.trim() && !nameBn.trim()) nextFieldErrors.name = at('productForm.errNameRequired');
    if (!trimmedSku) nextFieldErrors.sku = at('productForm.errSkuRequired');
    if (price <= 0) nextFieldErrors.price = at('productForm.errPriceRequired');

    if (trimmedVideoUrl && !parseYouTubeVideoId(trimmedVideoUrl)) {
      const vErr = at('productForm.videoError');
      setVideoError(vErr);
      showToast({
        type: 'error',
        title: at('productForm.videoTitle'),
        description: vErr,
      });
      return;
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.sku) setSkuError(nextFieldErrors.sku);
      showToast({
        type: 'error',
        title: at('common.status'),
        description:
          nextFieldErrors.name ||
          nextFieldErrors.price ||
          nextFieldErrors.sku ||
          at('productForm.errNameRequired'),
      });
      return;
    }

    setSaving(true);
    try {
      const client = supabase;

      // Fresh uniqueness check against DB (products.sku & product_variants.sku) + sibling variants
      const [{ data: prodSkus }, { data: varSkus }] = await Promise.all([
        client.from('products').select('id, sku'),
        client.from('product_variants').select('product_id, sku'),
      ]);

      const dbUsedUpper = new Set<string>();
      (prodSkus ?? []).forEach((r: { id: string; sku: string | null }) => {
        if (r.sku && (!isEditMode || r.id !== id)) {
          dbUsedUpper.add(r.sku.trim().toUpperCase());
        }
      });
      (varSkus ?? []).forEach((r: { product_id: string; sku: string | null }) => {
        if (r.sku && (!isEditMode || r.product_id !== id)) {
          dbUsedUpper.add(r.sku.trim().toUpperCase());
        }
      });
      setExistingSkusUpper(dbUsedUpper);

      if (dbUsedUpper.has(trimmedSku.toUpperCase())) {
        const msg = at('productForm.skuDuplicateDesc', { sku: trimmedSku });
        setSkuError(msg);
        showToast({ type: 'error', title: at('productForm.skuDuplicateTitle'), description: msg });
        setSaving(false);
        return;
      }

      const formSkusUpper = new Set<string>([trimmedSku.toUpperCase()]);
      const resolvedVariants = variants.map((v, idx) => {
        const vSku =
          v.sku.trim() ||
          buildVariantSku(trimmedSku, v.name_en, idx, new Set([...dbUsedUpper, ...formSkusUpper]));
        return { ...v, resolvedSku: vSku };
      });

      for (const v of resolvedVariants) {
        const upper = v.resolvedSku.toUpperCase();
        if (dbUsedUpper.has(upper) || formSkusUpper.has(upper)) {
          const msg = at('productForm.variantSkuDuplicateDesc', { sku: v.resolvedSku });
          setSkuError(msg);
          showToast({ type: 'error', title: at('productForm.skuDuplicateTitle'), description: msg });
          setSaving(false);
          return;
        }
        formSkusUpper.add(upper);
      }

      const resolvedNameEn = nameEn.trim() || nameBn.trim();
      const resolvedNameBn = nameBn.trim() || nameEn.trim();
      const asciiFromEn = resolvedNameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const asciiFromBn = resolvedNameBn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const finalSlug =
        slug.trim() ||
        asciiFromEn ||
        asciiFromBn ||
        `product-${Date.now().toString().slice(-6)}`;

      const parsedSaleStart = saleStartsAt ? new Date(saleStartsAt) : null;
      const parsedSaleEnd = saleEndsAt ? new Date(saleEndsAt) : null;

      const payload = {
        name_en: resolvedNameEn,
        name_bn: resolvedNameBn,
        slug: finalSlug,
        short_desc_en: shortDescEn.trim() || null,
        short_desc_bn: shortDescBn.trim() || null,
        description_en: descEn || null,
        description_bn: descBn || null,
        category_id: categoryId || null,
        brand_id: brandId || null,
        price: Number(price),
        sale_price:
          salePrice !== null && salePrice !== undefined && Number(salePrice) > 0
            ? Number(salePrice)
            : null,
        sale_starts_at:
          parsedSaleStart && !Number.isNaN(parsedSaleStart.getTime())
            ? parsedSaleStart.toISOString()
            : null,
        sale_ends_at:
          parsedSaleEnd && !Number.isNaN(parsedSaleEnd.getTime())
            ? parsedSaleEnd.toISOString()
            : null,
        cost_price: Number.isFinite(Number(costPrice)) ? Number(costPrice) : 0,
        sku: trimmedSku,
        barcode: barcode.trim() || null,
        stock: Number.isFinite(Number(stock)) ? Math.max(0, Number(stock)) : 0,
        low_stock_threshold: Number.isFinite(Number(lowStockThreshold))
          ? Math.max(0, Number(lowStockThreshold))
          : 5,
        track_stock: trackStock,
        supplier_id: supplierId || null,
        supplier_sku: supplierSku.trim() || null,
        supplier_product_url: supplierProductUrl.trim() || null,
        supplier_price:
          supplierPrice !== null && supplierPrice !== undefined ? Number(supplierPrice) : null,
        estimated_delivery_days:
          Number.isFinite(Number(estimatedDeliveryDays)) && Number(estimatedDeliveryDays) >= 1
            ? Number(estimatedDeliveryDays)
            : 3,
        specifications,
        warranty_en: warrantyEn.trim() || null,
        warranty_bn: warrantyBn.trim() || null,
        seo_title_en: seoTitleEn.trim() || null,
        seo_title_bn: seoTitleBn.trim() || null,
        seo_desc_en: seoDescEn.trim() || null,
        seo_desc_bn: seoDescBn.trim() || null,
        is_active: isActive,
        is_featured: isFeatured,
        is_new: isNew,
        video_url: trimmedVideoUrl || null,
        updated_at: new Date().toISOString(),
      };

      let productId = id;
      let videoSkippedDueToMissingColumn = false;

      if (isEditMode && id) {
        let { error: updErr } = await client.from('products').update(payload).eq('id', id);
        if (updErr && isMissingColumnError(updErr, 'video_url')) {
          if (payload.video_url) {
            videoSkippedDueToMissingColumn = true;
          }
          const fallbackPayload = { ...payload };
          delete (fallbackPayload as any).video_url;
          const retryRes = await client.from('products').update(fallbackPayload).eq('id', id);
          updErr = retryRes.error;
        }
        if (updErr) throw updErr;
      } else {
        let { data: newProd, error: insErr } = await insertOrUpdateWithOptionalIsDemo<Product>(
          (includeIsDemo) =>
            client
              .from('products')
              .insert({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) })
              .select()
              .single(),
        );
        if ((insErr && isMissingColumnError(insErr, 'video_url')) || (!newProd && insErr)) {
          if (insErr && isMissingColumnError(insErr, 'video_url') && payload.video_url) {
            videoSkippedDueToMissingColumn = true;
          }
          const fallbackPayload = { ...payload };
          delete (fallbackPayload as any).video_url;
          const retryRes = await insertOrUpdateWithOptionalIsDemo<Product>(
            (includeIsDemo) =>
              client
                .from('products')
                .insert({ ...fallbackPayload, ...(includeIsDemo ? { is_demo: false } : {}) })
                .select()
                .single(),
          );
          newProd = retryRes.data;
          insErr = retryRes.error;
        }
        if (insErr || !newProd) throw insErr || new Error('Failed to create product');
        productId = newProd.id;
      }

      if (productId) {
        // 1. Save Images (strictly permanent public URLs only; never persist blob/base64)
        const { error: delImgErr } = await client
          .from('product_images')
          .delete()
          .eq('product_id', productId);
        if (delImgErr) throw delImgErr;

        const cleanProductImages = uploadedImages
          .map((url) => sanitizePersistedImageUrl(url, 'product-images'))
          .filter((url): url is string => Boolean(url));

        if (cleanProductImages.length > 0) {
          const imgInserts = cleanProductImages.map((url, idx) => ({
            product_id: productId,
            image_url: url,
            alt_en: `${resolvedNameEn} - View ${idx + 1}`,
            alt_bn: `${resolvedNameBn} - ছবি ${idx + 1}`,
            sort_order: idx,
          }));
          const { error: imgErr } = await client.from('product_images').insert(imgInserts);
          if (imgErr) throw imgErr;
        }

        // 2. Save Variants (preserve existing IDs to keep order_items links intact; fallback if image_urls column pending)
        const keptVariantIds = new Set(
          resolvedVariants.map((v) => v.id).filter((vid): vid is string => Boolean(vid)),
        );
        const removedVariantIds = loadedVariantIds.filter((vid) => !keptVariantIds.has(vid));
        if (removedVariantIds.length > 0) {
          const { error: delVarErr } = await client
            .from('product_variants')
            .delete()
            .in('id', removedVariantIds);
          if (delVarErr) throw delVarErr;
        }

        const buildVariantRow = (v: (typeof resolvedVariants)[number], includeImageUrls: boolean) => {
          const cleanVariantUrls = v.image_urls
            .map((url) => sanitizePersistedImageUrl(url, 'product-images'))
            .filter((url): url is string => Boolean(url));
          const cleanPrimaryVariantUrl =
            cleanVariantUrls[0] || sanitizePersistedImageUrl(v.image_url, 'product-images') || null;
          const base = {
            product_id: productId,
            name_en: v.name_en.trim() || v.name_bn.trim() || 'Default',
            name_bn: v.name_bn.trim() || v.name_en.trim() || 'ডিফল্ট',
            sku: v.resolvedSku,
            price_override:
              v.price_override !== null && v.price_override !== undefined
                ? Number(v.price_override)
                : null,
            cost_override:
              v.cost_override !== null && v.cost_override !== undefined
                ? Number(v.cost_override)
                : null,
            stock: Number.isFinite(Number(v.stock)) ? Math.max(0, Number(v.stock)) : 0,
            image_url: cleanPrimaryVariantUrl,
            is_active: true,
          };
          return includeImageUrls ? { ...base, image_urls: cleanVariantUrls } : base;
        };

        const existingVariantsToUpdate = resolvedVariants.filter((v) => Boolean(v.id));
        for (const v of existingVariantsToUpdate) {
          const { error: updVarErr } = await client
            .from('product_variants')
            .update(buildVariantRow(v, true))
            .eq('id', v.id!);
          if (updVarErr) {
            if (isMissingColumnError(updVarErr, 'image_urls')) {
              const { error: fallbackUpdErr } = await client
                .from('product_variants')
                .update(buildVariantRow(v, false))
                .eq('id', v.id!);
              if (fallbackUpdErr) throw fallbackUpdErr;
            } else {
              throw updVarErr;
            }
          }
        }

        const newVariantsToInsert = resolvedVariants.filter((v) => !v.id);
        if (newVariantsToInsert.length > 0) {
          const { error: insVarErr } = await client
            .from('product_variants')
            .insert(newVariantsToInsert.map((v) => buildVariantRow(v, true)));
          if (insVarErr) {
            if (isMissingColumnError(insVarErr, 'image_urls')) {
              const { error: fallbackInsErr } = await client
                .from('product_variants')
                .insert(newVariantsToInsert.map((v) => buildVariantRow(v, false)));
              if (fallbackInsErr) throw fallbackInsErr;
            } else {
              throw insVarErr;
            }
          }
        }

        await logActivity(
          isEditMode ? 'UPDATE_PRODUCT' : 'CREATE_PRODUCT',
          'products',
          productId,
          { name: resolvedNameEn, sku: trimmedSku },
        );
      }

      clearHomeCache();
      if (videoSkippedDueToMissingColumn) {
        showToast({
          type: 'warning',
          title: isEditMode ? 'Product Updated' : 'Product Created',
          description: at('productForm.videoMigrationNotice'),
        });
      } else {
        showToast({
          type: 'success',
          title: isEditMode ? 'Product Updated' : 'Product Created',
          description: `${resolvedNameEn} has been saved successfully.`,
        });
      }
      navigate('/admin/products');
    } catch (err: unknown) {
      const pgErr = err as { code?: string; message?: string };
      if (pgErr?.code === '23505' || pgErr?.message?.toLowerCase().includes('duplicate')) {
        const msg = at('productForm.skuDuplicateDesc', { sku: trimmedSku });
        setSkuError(msg);
        showToast({
          type: 'error',
          title: at('productForm.skuDuplicateTitle'),
          description: msg,
        });
      } else {
        showToast({
          type: 'error',
          title: 'Save Failed',
          description: pgErr?.message || 'Database error occurred',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Safe delete logic
  const handleDeleteProduct = async () => {
    if (!supabase || !id) return;
    setDeleting(true);
    try {
      const { data: orders } = await supabase
        .from('order_items')
        .select('id')
        .eq('product_id', id)
        .limit(1);

      if (orders && orders.length > 0) {
        await supabase
          .from('products')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('id', id);
        showToast({
          type: 'warning',
          title: 'Product Deactivated',
          description: 'This product has orders, so it was deactivated to maintain order records.',
        });
      } else {
        await supabase.from('product_images').delete().eq('product_id', id);
        await supabase.from('product_variants').delete().eq('product_id', id);
        await supabase.from('products').delete().eq('id', id);
        showToast({ type: 'success', title: 'Product Deleted permanently' });
      }

      navigate('/admin/products');
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" className="text-[#F47125]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveProduct} className="space-y-6 pb-16" noValidate>
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/products"
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] text-[#475569] dark:text-[#B8C5D8] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2844] transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
              {isEditMode
                ? at('productForm.editTitle', {
                    name:
                      tAdminField({ name_bn: nameBn, name_en: nameEn }, 'name') ||
                      nameEn ||
                      nameBn ||
                      '...',
                  })
                : at('productForm.newTitle')}
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#B8C5D8]">
              {at('productForm.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isEditMode && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 hover:border-red-300 dark:hover:border-red-500/40"
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              {at('common.delete')}
            </Button>
          )}

          <Button
            type="submit"
            size="sm"
            disabled={saving}
            className="bg-[#F47125] text-white hover:bg-[#D95F18] gap-1.5"
          >
            <Save className="h-4 w-4" />
            {saving ? at('common.saving') : at('productForm.saveProduct')}
          </Button>
        </div>
      </div>

      {/* Dismissible 5-Step Quick Guide */}
      <QuickGuideBanner
        guideKey="product_form"
        title={at('productForm.guideTitle')}
        subtitle={at('productForm.guideSubtitle')}
        steps={[
          at('productForm.guideStep1'),
          at('productForm.guideStep2'),
          at('productForm.guideStep3'),
          at('productForm.guideStep4'),
          at('productForm.guideStep5'),
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column: Primary Product Data (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Section 1: Basic Information */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              {at('productForm.sec1')}
            </h2>

            {/* Bilingual Name */}
            <BilingualField
              label={at('productForm.titleLabel')}
              required
              valueBn={nameBn}
              valueEn={nameEn}
              onChangeBn={(val) => {
                setNameBn(val);
                if (val.trim()) {
                  setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
              onChangeEn={handleNameEnChange}
              helperText={at('productForm.titleHint')}
              tip={at('productForm.titleTip')}
              error={fieldErrors.name}
              placeholderBn="যেমন: সাউন্ডওয়েভ পডস প্রো ইয়ারবাডস"
              placeholderEn="e.g. SoundWave Pods Pro Wireless Earbuds"
            />

            {/* Slug */}
            <div>
              <AdminFieldLabel
                label={at('productForm.slugLabel')}
                optional
                hint={at('productForm.slugHint')}
              />
              <div className="flex items-center rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] px-3 bg-[#F8FAFC] dark:bg-[#0E1729] focus-within:border-[#F47125] focus-within:bg-white dark:focus-within:bg-[#0E1729]">
                <span className="text-xs font-mono text-[#475569] dark:text-[#B8C5D8]">/product/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="soundwave-pods-pro-earbuds"
                  className="w-full bg-transparent py-2.5 text-xs font-mono text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none pl-1"
                />
              </div>
            </div>

            {/* Short Description */}
            <BilingualField
              label={at('productForm.shortDescLabel')}
              optional
              isTextarea
              rows={2}
              valueBn={shortDescBn}
              valueEn={shortDescEn}
              onChangeBn={setShortDescBn}
              onChangeEn={setShortDescEn}
              helperText={at('productForm.shortDescHint')}
              placeholderBn="যেমন: ৪০ ঘণ্টা ব্যাটারি ব্যাকআপ ও নয়েজ ক্যান্সেলেশনসহ প্রিমিয়াম ইয়ারবাডস"
              placeholderEn="e.g. Active noise cancelling earbuds with 40h battery life & fast Type-C charging"
            />

            {/* Rich Text Full Description with BN/EN tabs */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
                    {at('productForm.fullDesc')}
                  </label>
                  <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
                    {at('guide.optionalTag')}
                  </span>
                </div>
                <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] p-0.5 bg-[#F1F5F9] dark:bg-[#0E1729] text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setDescLangTab('bn')}
                    className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      descLangTab === 'bn'
                        ? 'bg-[#C2410C] dark:bg-[#F47125] text-white'
                        : 'text-[#334155] dark:text-[#B8C5D8]'
                    }`}
                  >
                    বাংলা (BN) {descBn.trim() ? '✓' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDescLangTab('en')}
                    className={`rounded px-2.5 py-1 transition-colors cursor-pointer ${
                      descLangTab === 'en'
                        ? 'bg-[#C2410C] dark:bg-[#F47125] text-white'
                        : 'text-[#334155] dark:text-[#B8C5D8]'
                    }`}
                  >
                    English (EN) {descEn.trim() ? '✓' : ''}
                  </button>
                </div>
              </div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-[#475569] dark:text-[#B8C5D8]">
                  {at('productForm.fullDescHint')}
                </span>
                <span className="font-semibold text-[#C2410C] dark:text-[#FF9458]">
                  {descLangTab === 'bn' ? at('guide.tabCueBn') : at('guide.tabCueEn')}
                </span>
              </div>

              {descLangTab === 'bn' ? (
                <SimpleRichTextEditor
                  value={descBn}
                  onChange={setDescBn}
                  placeholder="যেমন: পণ্যের বৈশিষ্ট্য, বক্সে কী কী থাকছে, চার্জিং সময় ও ব্যবহারবিধি বাংলায় লিখুন..."
                />
              ) : (
                <SimpleRichTextEditor
                  value={descEn}
                  onChange={setDescEn}
                  placeholder="e.g. Key features, box contents, battery capacity, and usage instructions in English..."
                />
              )}
            </div>
          </div>

          {/* Section 2: Pricing & Profit Margins */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('productForm.sec2')}
              </h2>
              {isBelowCost && (
                <span className="flex items-center gap-1 text-xs font-bold text-red-800 dark:text-red-200 bg-red-50 border border-red-300 dark:bg-red-500/20 dark:border-red-500/40 px-2.5 py-0.5 rounded-md">
                  <AlertTriangle className="h-3.5 w-3.5" /> {at('productForm.belowCostWarn')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <AdminFieldLabel
                  label="বিক্রয় মূল্য (৳)"
                  required
                  tip={at('productForm.priceTip')}
                />
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={price || ''}
                  onChange={(e) => {
                    const nextVal = e.target.value ? Number(e.target.value) : 0;
                    setPrice(nextVal);
                    if (nextVal > 0) {
                      setFieldErrors((prev) => ({ ...prev, price: undefined }));
                    }
                  }}
                  placeholder="1490"
                  error={fieldErrors.price}
                  className="font-bold text-sm tabular-nums"
                />
              </div>

              <div>
                <AdminFieldLabel
                  label="অফার মূল্য (৳)"
                  optional
                  tip={at('productForm.salePriceTip')}
                />
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={salePrice ?? ''}
                  onChange={(e) =>
                    setSalePrice(e.target.value ? Number(e.target.value) : null)
                  }
                  placeholder="1250"
                  className="text-[#C2410C] dark:text-[#FF9458] font-bold text-sm tabular-nums"
                />
              </div>

              <div>
                <AdminFieldLabel
                  label="কেনা মূল্য (৳)"
                  required
                  tip={at('productForm.costPriceTip')}
                />
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={costPrice || ''}
                  onChange={(e) => setCostPrice(e.target.value ? Number(e.target.value) : 0)}
                  placeholder="920"
                  className="font-bold text-sm text-[#0F1A2C] dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>

            {/* Live Profit & Margin Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0E1729] border border-[#CBD5E1] dark:border-[#2D4063] p-4 text-xs">
              <div>
                <span className="font-medium text-[#334155] dark:text-[#B8C5D8]">{at('productForm.grossProfit')}</span>{' '}
                <span className={`font-black text-base ml-1 tabular-nums ${marginAmt >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                  {formatAdminPrice(marginAmt)}
                </span>
              </div>
              <div>
                <span className="font-medium text-[#334155] dark:text-[#B8C5D8]">{at('productForm.grossMargin')}</span>{' '}
                <span className={`font-black text-base ml-1 tabular-nums ${Number(marginPct) >= 20 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}`}>
                  {marginPct}%
                </span>
              </div>
            </div>

            {/* Flash Sale Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div>
                <AdminFieldLabel
                  label={at('productForm.flashStarts')}
                  optional
                />
                <AdminDateTimeInput
                  value={saleStartsAt}
                  onChange={setSaleStartsAt}
                />
              </div>
              <div>
                <AdminFieldLabel
                  label={at('productForm.flashEnds')}
                  optional
                />
                <AdminDateTimeInput
                  value={saleEndsAt}
                  onChange={setSaleEndsAt}
                />
              </div>
            </div>
          </div>

          {/* Section 3: Product Images Gallery */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                  {at('productForm.sec3')}
                </h2>
                <ProductImageGuideButton />
              </div>
              <span className="text-xs font-semibold text-[#475569] dark:text-[#B8C5D8] tabular-nums">
                {at('uploader.countLabel', { count: uploadedImages.length })} / 20
              </span>
            </div>
            <ImageUploader
              bucket="product-images"
              multiple
              images={uploadedImages}
              onChange={setUploadedImages}
              onUploadingChange={setMainImagesUploading}
              maxImages={20}
            />
          </div>

          {/* Section 3.5: Product Video (YouTube Link) */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                  {at('productForm.videoTitle')}
                </h2>
                <InfoTipButton
                  tip={at('productForm.videoTip')}
                  example={at('productForm.videoExample')}
                  label={at('productForm.videoTitle')}
                />
              </div>
              <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
                {at('guide.optionalTag')}
              </span>
            </div>

            <AdminFieldWrapper
              label={at('productForm.videoFieldLabel')}
              optional
              hint={at('productForm.videoFieldHint')}
              error={videoError}
            >
              <Input
                type="url"
                value={videoUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setVideoUrl(val);
                  if (val.trim() && !parseYouTubeVideoId(val)) {
                    setVideoError(at('productForm.videoError'));
                  } else {
                    setVideoError(undefined);
                  }
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="text-xs font-mono"
              />
            </AdminFieldWrapper>

            {videoUrl.trim() && parseYouTubeVideoId(videoUrl) && (
              <div className="flex items-center gap-3 rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] p-3">
                <img
                  src={`https://img.youtube.com/vi/${parseYouTubeVideoId(videoUrl)}/mqdefault.jpg`}
                  alt="YouTube Preview"
                  className="h-16 w-28 rounded-lg object-cover border"
                />
                <div>
                  <p className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
                    {at('productForm.videoPreviewReady')}
                  </p>
                  <p className="text-[11px] font-mono text-[#5B6577] dark:text-slate-400">
                    Video ID: {parseYouTubeVideoId(videoUrl)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Product Variants */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                    {at('productForm.sec4')}
                  </h2>
                  <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
                    {at('guide.optionalTag')}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#B8C5D8]">
                  {at('productForm.variantsHint')}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addVariantRow}>
                <Plus className="h-3.5 w-3.5 mr-1" /> {at('productForm.addVariant')}
              </Button>
            </div>

            {variants.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#B8C5D8] py-2">
                {at('productForm.variantsHint')}
              </p>
            ) : (
              <div className="space-y-4">
                {variants.map((v, i) => (
                  <div
                    key={i}
                    className="space-y-3 rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] p-3.5 text-xs bg-[#F8FAFC] dark:bg-[#0E1729]"
                  >
                    <div className="flex flex-wrap items-end gap-2.5">
                      <div className="min-w-[120px] flex-1">
                        <label className="block text-[11px] font-bold text-[#334155] dark:text-[#B8C5D8] mb-1">
                          Name (EN)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Matte Black / XL"
                          value={v.name_en}
                          onChange={(e) => updateVariantRow(i, 'name_en', e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] px-2.5 py-2 text-xs bg-white dark:bg-[#131E33] text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                        />
                      </div>

                      <div className="min-w-[120px] flex-1">
                        <label className="block text-[11px] font-bold text-[#334155] dark:text-[#B8C5D8] mb-1">
                          Name (BN)
                        </label>
                        <input
                          type="text"
                          placeholder="যেমন: ম্যাট কালো / XL"
                          value={v.name_bn}
                          onChange={(e) => updateVariantRow(i, 'name_bn', e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] px-2.5 py-2 text-xs bg-white dark:bg-[#131E33] text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                        />
                      </div>

                      <div className="min-w-[180px] flex-1">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-[#334155] dark:text-[#B8C5D8]">
                            Variant SKU
                          </label>
                          <div className="inline-flex rounded-md border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-0.5 text-[10px] font-bold">
                            <button
                              type="button"
                              onClick={() => updateVariantRow(i, 'skuMode', 'auto')}
                              className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                                v.skuMode === 'auto'
                                  ? 'bg-[#C2410C] dark:bg-[#F47125] text-white'
                                  : 'text-[#475569] dark:text-[#B8C5D8]'
                              }`}
                            >
                              {at('productForm.skuModeAuto')}
                            </button>
                            <button
                              type="button"
                              onClick={() => updateVariantRow(i, 'skuMode', 'manual')}
                              className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                                v.skuMode === 'manual'
                                  ? 'bg-[#17263E] dark:bg-slate-600 text-white'
                                  : 'text-[#475569] dark:text-[#B8C5D8]'
                              }`}
                            >
                              {at('productForm.skuModeManual')}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            placeholder="e.g. MB-EB-001-BLK"
                            value={v.sku}
                            onChange={(e) => {
                              updateVariantRow(i, 'sku', e.target.value);
                              setSkuError(null);
                            }}
                            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] px-2.5 py-2 font-mono text-xs font-semibold bg-white dark:bg-[#131E33] text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                          />
                          {v.skuMode === 'auto' && (
                            <button
                              type="button"
                              onClick={() => regenerateVariantSku(i)}
                              title={at('productForm.generateNewSku')}
                              aria-label={at('productForm.generateNewSku')}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] text-[#C2410C] dark:text-[#FF9458] hover:bg-[#F47125]/10 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="w-24">
                        <label className="block text-[11px] font-bold text-[#334155] dark:text-[#B8C5D8] mb-1">
                          Price (৳)
                        </label>
                        <input
                          type="number"
                          placeholder="1550"
                          value={v.price_override ?? ''}
                          onChange={(e) =>
                            updateVariantRow(
                              i,
                              'price_override',
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] px-2 py-2 text-xs bg-white dark:bg-[#131E33] text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none tabular-nums"
                        />
                      </div>

                      <div className="w-20">
                        <label className="block text-[11px] font-bold text-[#334155] dark:text-[#B8C5D8] mb-1">
                          Stock
                        </label>
                        <input
                          type="number"
                          placeholder="10"
                          value={v.stock}
                          onChange={(e) => updateVariantRow(i, 'stock', Number(e.target.value))}
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] px-2 py-2 text-xs bg-white dark:bg-[#131E33] font-bold text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none tabular-nums"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeVariantRow(i)}
                        aria-label={at('common.delete')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Variant Multi-Image Gallery */}
                    <div className="border-t border-[#CBD5E1]/70 dark:border-[#2D4063] pt-3">
                      <ImageUploader
                        compact
                        multiple
                        maxImages={15}
                        bucket="product-images"
                        label={at('productForm.variantImagesLabel')}
                        images={v.image_urls}
                        onUploadingChange={(isUploading) => {
                          setUploadingVariantKeys((prev) => {
                            const has = prev.has(i);
                            if (isUploading === has) return prev;
                            const next = new Set(prev);
                            if (isUploading) next.add(i);
                            else next.delete(i);
                            return next;
                          });
                        }}
                        onChange={(urls: string[]) => {
                          setVariants((prev) =>
                            prev.map((row, idx) =>
                              idx === i
                                ? {
                                    ...row,
                                    image_urls: urls,
                                    image_url: urls[0] ?? null,
                                  }
                                : row,
                            ),
                          );
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 5: Technical Specifications */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2.5">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                    {at('productForm.sec5')}
                  </h2>
                  <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
                    {at('guide.optionalTag')}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#B8C5D8]">
                  {at('productForm.specsHint')}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={addSpecRow}>
                <Plus className="h-3.5 w-3.5 mr-1" /> {at('productForm.addRow')}
              </Button>
            </div>

            {specifications.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#B8C5D8] py-2">
                {at('productForm.specsHint')}
              </p>
            ) : (
              <div className="space-y-2">
                {specifications.map((row, i) => (
                  <div key={i} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center text-xs">
                    <input
                      type="text"
                      placeholder="e.g. Battery"
                      value={row.key_en}
                      onChange={(e) => updateSpecRow(i, 'key_en', e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 py-2 text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="যেমন: ব্যাটারি"
                      value={row.key_bn}
                      onChange={(e) => updateSpecRow(i, 'key_bn', e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 py-2 text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="e.g. 40 Hours"
                      value={row.value_en}
                      onChange={(e) => updateSpecRow(i, 'value_en', e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 py-2 text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="যেমন: ৪০ ঘণ্টা"
                      value={row.value_bn}
                      onChange={(e) => updateSpecRow(i, 'value_bn', e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 py-2 text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeSpecRow(i)}
                      aria-label={at('common.delete')}
                      className="text-red-700 hover:text-red-800 dark:text-red-300 dark:hover:text-red-200 p-1.5 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Taxonomy, Inventory & Dropshipping Details (1 col) */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          {/* Section 6: Status & Visibility */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <div className="border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
                {at('productForm.visibility')}
              </h2>
              <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#B8C5D8]">
                {at('productForm.visibilityHint')}
              </p>
            </div>

            <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
              <span>{at('productForm.activeInStore')}</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded text-[#F47125]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
              <span>{at('productForm.featuredHome')}</span>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded text-[#F47125]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
              <span>{at('productForm.markNew')}</span>
              <input
                type="checkbox"
                checked={isNew}
                onChange={(e) => setIsNew(e.target.checked)}
                className="h-4 w-4 rounded text-[#F47125]"
              />
            </label>
          </div>

          {/* Section 7: Category & Brand */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
              {at('productForm.catBrand')}
            </h2>

            <div>
              <AdminFieldLabel
                label={at('nav.categories')}
                optional
                hint={at('productForm.categoryHint')}
              />
              <select
                value={categoryId}
                onChange={(e) => {
                  const nextCat = e.target.value;
                  setCategoryId(nextCat);
                  if (!isEditMode && skuMode === 'auto' && !skuManuallyEdited) {
                    regenerateMainSku(nextCat, brandId);
                  }
                }}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="">{at('productForm.selectCategory')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {tAdminField(c, 'name')} ({c.name_bn} / {c.name_en})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <AdminFieldLabel
                label={at('nav.brands')}
                optional
                hint={at('productForm.brandHint')}
              />
              <select
                value={brandId}
                onChange={(e) => {
                  const nextBrand = e.target.value;
                  setBrandId(nextBrand);
                  if (!isEditMode && skuMode === 'auto' && !skuManuallyEdited) {
                    regenerateMainSku(categoryId, nextBrand);
                  }
                }}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="">{at('productForm.selectBrand')}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 8: Inventory & SKU */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
              {at('productForm.invTracking')}
            </h2>

            <div className="space-y-1.5">
              <AdminFieldLabel
                label={at('productForm.skuLabel')}
                required
                tip={at('productForm.skuTip')}
                hint={skuMode === 'auto' ? at('productForm.skuAutoHint') : at('productForm.skuManualHint')}
                rightSlot={
                  <div
                    role="radiogroup"
                    aria-label="SKU Mode"
                    className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-[#F1F5F9] dark:bg-[#0E1729] p-0.5 text-[11px] font-bold"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={skuMode === 'auto'}
                      onClick={() => {
                        setSkuMode('auto');
                        if (!sku.trim()) {
                          regenerateMainSku();
                        }
                      }}
                      className={`rounded-md px-2.5 py-0.5 transition-colors cursor-pointer ${
                        skuMode === 'auto'
                          ? 'bg-[#C2410C] dark:bg-[#F47125] text-white'
                          : 'text-[#334155] dark:text-[#B8C5D8]'
                      }`}
                    >
                      {at('productForm.skuModeAuto')}
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={skuMode === 'manual'}
                      onClick={() => setSkuMode('manual')}
                      className={`rounded-md px-2.5 py-0.5 transition-colors cursor-pointer ${
                        skuMode === 'manual'
                          ? 'bg-[#17263E] dark:bg-slate-600 text-white'
                          : 'text-[#334155] dark:text-[#B8C5D8]'
                      }`}
                    >
                      {at('productForm.skuModeManual')}
                    </button>
                  </div>
                }
              />

              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <Input
                    type="text"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value);
                      setSkuManuallyEdited(true);
                      setSkuError(null);
                      if (e.target.value.trim()) {
                        setFieldErrors((prev) => ({ ...prev, sku: undefined }));
                      }
                    }}
                    placeholder="MB-EB-001"
                    required
                    className="font-mono text-xs font-bold"
                  />
                </div>
                {skuMode === 'auto' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSkuManuallyEdited(false);
                      regenerateMainSku();
                    }}
                    title={at('productForm.generateNewSku')}
                    aria-label={at('productForm.generateNewSku')}
                    className="min-h-[44px] sm:min-h-[38px] shrink-0 px-2.5 text-xs"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5 text-[#C2410C] dark:text-[#FF9458]" />}
                  >
                    <span className="hidden xl:inline">{at('productForm.generateNewSku')}</span>
                  </Button>
                )}
              </div>

              <AdminFieldError error={skuError || fieldErrors.sku} />
            </div>

            <div>
              <AdminFieldLabel
                label="Barcode / UPC"
                optional
                hint={at('productForm.barcodeHint')}
              />
              <Input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="8901234567890"
                className="font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <AdminFieldLabel
                  label={at('productForm.availableStock')}
                  required
                  hint={at('productForm.stockHint')}
                />
                <Input
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  placeholder="10"
                  className="font-bold text-xs tabular-nums"
                />
              </div>

              <div>
                <AdminFieldLabel
                  label={at('productForm.lowThreshold')}
                  optional
                  hint={at('productForm.thresholdHint')}
                />
                <Input
                  type="number"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                  placeholder="5"
                  className="text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Section 9: Dropshipping Supplier Details */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
              {at('productForm.dropshipSupplier')}
            </h2>

            <div>
              <AdminFieldLabel
                label={at('products.col.supplier')}
                optional
                hint={at('productForm.supplierHint')}
              />
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="">{at('productForm.selectSupplier')}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <AdminFieldLabel
                label="Supplier SKU"
                optional
                hint={at('productForm.supplierSkuHint')}
              />
              <Input
                type="text"
                value={supplierSku}
                onChange={(e) => setSupplierSku(e.target.value)}
                placeholder="SUP-TWS-99"
                className="text-xs font-mono"
              />
            </div>

            <div>
              <AdminFieldLabel
                label={at('suppliers.website')}
                optional
                hint={at('productForm.supplierUrlHint')}
              />
              <Input
                type="url"
                value={supplierProductUrl}
                onChange={(e) => setSupplierProductUrl(e.target.value)}
                placeholder="https://supplier-catalog.com/item-123"
                className="text-xs"
              />
            </div>

            <div>
              <AdminFieldLabel
                label={at('productForm.deliveryDays')}
                optional
                hint={at('productForm.deliveryDaysHint')}
              />
              <Input
                type="number"
                min="1"
                value={estimatedDeliveryDays}
                onChange={(e) => setEstimatedDeliveryDays(Number(e.target.value))}
                placeholder="3"
                className="text-xs tabular-nums"
              />
            </div>
          </div>

          {/* Section 10: Warranty & Search Engine Optimization */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#23334F] pb-2">
              {at('productForm.warrantySeo')}
            </h2>

            <BilingualField
              label="Warranty Info"
              optional
              valueBn={warrantyBn}
              valueEn={warrantyEn}
              onChangeBn={setWarrantyBn}
              onChangeEn={setWarrantyEn}
              helperText={at('productForm.warrantyHint')}
              placeholderBn="যেমন: ৬ মাসের অফিশিয়াল রিপ্লেসমেন্ট ওয়ারেন্টি"
              placeholderEn="e.g. 6 Months Official Replacement Warranty"
            />

            <BilingualField
              label="SEO Meta Title"
              optional
              valueBn={seoTitleBn}
              valueEn={seoTitleEn}
              onChangeBn={setSeoTitleBn}
              onChangeEn={setSeoTitleEn}
              helperText={at('productForm.seoTitleHint')}
              placeholderBn="যেমন: সাউন্ডওয়েভ পডস প্রো ইয়ারবাডস সেরা দাম বাংলাদেশে"
              placeholderEn="e.g. SoundWave Pods Pro Price in Bangladesh | MartBari"
            />

            <BilingualField
              label="SEO Meta Description"
              optional
              isTextarea
              rows={2}
              valueBn={seoDescBn}
              valueEn={seoDescEn}
              onChangeBn={setSeoDescBn}
              onChangeEn={setSeoDescEn}
              helperText={at('productForm.seoDescHint')}
              placeholderBn="যেমন: সারাদেশে ক্যাশ অন ডেলিভারিতে অরিজিনাল ইয়ারবাডস অর্ডার করুন..."
              placeholderEn="e.g. Order original SoundWave Pods Pro with fast nationwide COD delivery..."
            />
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          isOpen={true}
          title={at('products.deleteTitle')}
          message={`${at('common.confirmProceed')} (${nameEn})`}
          confirmLabel={deleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteProduct()}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </form>
  );
};
