import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  GripVertical,
  Megaphone,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AdminDateInput, AdminDateTimePreview } from '../../components/admin/AdminDateInput';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldError, AdminFieldLabel, AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { AutoTranslateField } from '../../components/admin/AutoTranslateField';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { logActivity } from '../../lib/auth';
import { ADMIN_TIMEZONE, formatAdminNumericDate, formatPrice } from '../../lib/format';
import { resolvePublicImageUrl, sanitizePersistedImageUrl } from '../../lib/imageUrls';
import { supabase } from '../../lib/supabase';
import { translateBatchFields } from '../../lib/translateService';
import { cn } from '../../lib/utils';
import type { Campaign, CampaignProduct } from '../../types/database';
import { clearHomeCache } from '../HomePage';

interface CatalogProductOption {
  id: string;
  name_bn: string;
  name_en: string;
  slug: string;
  sku: string | null;
  price: number;
  sale_price: number | null;
  image_url: string | null;
}

interface CampaignWithProducts extends Campaign {
  productIds: string[];
}

interface FormErrors {
  title?: string;
  buttonLink?: string;
  imageUrl?: string;
  endsAt?: string;
}

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; details?: string; hint?: string };
  const msg = `${e.message || ''} ${e.details || ''} ${e.hint || ''}`.toLowerCase();
  return (
    e.code === '42P01' ||
    e.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

function validateSafeLink(raw: string): boolean {
  const val = raw.trim();
  if (!val) return true;
  const lower = val.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }
  if (val.startsWith('/') && !val.startsWith('//')) {
    return !/[\s<>"'`]/.test(val);
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateSafeImageUrl(raw: string): boolean {
  const val = raw.trim();
  if (!val) return true;
  const lower = val.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Converts a YYYY-MM-DD + optional HH:mm in Asia/Dhaka (+06:00) into UTC ISO string.
 */
function dhakaDateTimeToIso(
  dateStr: string,
  timeStr: string,
  defaultTime: '00:00' | '23:59',
): string | null {
  if (!dateStr.trim()) return null;
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr.trim()) ? timeStr.trim() : defaultTime;
  const seconds = defaultTime === '23:59' && safeTime === '23:59' ? '59' : '00';
  const parsed = new Date(`${dateStr.trim()}T${safeTime}:${seconds}+06:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/**
 * Parses a UTC ISO timestamp back to Asia/Dhaka YYYY-MM-DD and HH:mm for AdminDateInput + time input.
 */
function isoToDhakaDateAndTime(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ADMIN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  const hour = pick('hour') === '24' ? '00' : pick('hour');
  return {
    date: `${pick('year')}-${pick('month')}-${pick('day')}`,
    time: `${hour}:${pick('minute')}`,
  };
}

export const AdminCampaignsPage: React.FC = () => {
  const { showToast } = useToast();
  const { adminLang, at, tAdminField } = useAdminLanguage();

  const [campaigns, setCampaigns] = useState<CampaignWithProducts[]>([]);
  const [products, setProducts] = useState<CatalogProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);
  const [showFixGuide, setShowFixGuide] = useState(false);

  // Drag reorder state for campaign list
  const [dragCampaignId, setDragCampaignId] = useState<string | null>(null);

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CampaignWithProducts | null>(null);
  const [labelBn, setLabelBn] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [buttonTextBn, setButtonTextBn] = useState('');
  const [buttonTextEn, setButtonTextEn] = useState('');
  const [buttonLink, setButtonLink] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [startsDate, setStartsDate] = useState('');
  const [startsTime, setStartsTime] = useState('00:00');
  const [endsDate, setEndsDate] = useState('');
  const [endsTime, setEndsTime] = useState('23:59');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [dragSelectedProdId, setDragSelectedProdId] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteCandidate, setDeleteCandidate] = useState<CampaignWithProducts | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [campRes, prodRes] = await Promise.all([
        supabase
          .from('campaigns')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false }),
        supabase
          .from('public_products')
          .select('id, name_bn, name_en, slug, sku, price, sale_price')
          .order('created_at', { ascending: false })
          .limit(300),
      ]);

      if (campRes.error) {
        if (isMissingTableError(campRes.error)) {
          setMigrationMissing(true);
          setCampaigns([]);
          setLoading(false);
          return;
        }
        throw campRes.error;
      }

      setMigrationMissing(false);
      const campaignRows = (campRes.data ?? []) as Campaign[];

      // Load linked campaign products if any campaigns exist
      const productMapByCampaign = new Map<string, string[]>();
      if (campaignRows.length > 0) {
        const { data: linkData, error: linkErr } = await supabase
          .from('campaign_products')
          .select('campaign_id, product_id, sort_order')
          .in(
            'campaign_id',
            campaignRows.map((c) => c.id),
          )
          .order('sort_order', { ascending: true });

        if (!linkErr && linkData) {
          (linkData as CampaignProduct[]).forEach((row) => {
            const list = productMapByCampaign.get(row.campaign_id) ?? [];
            list.push(row.product_id);
            productMapByCampaign.set(row.campaign_id, list);
          });
        }
      }

      setCampaigns(
        campaignRows.map((c) => ({
          ...c,
          productIds: productMapByCampaign.get(c.id) ?? [],
        })),
      );

      // Load product thumbnails for picker & selected list
      const rawProducts = (prodRes.data ?? []) as Array<{
        id: string;
        name_bn: string;
        name_en: string;
        slug: string;
        sku: string | null;
        price: number;
        sale_price: number | null;
      }>;

      if (rawProducts.length > 0) {
        const { data: imgRows } = await supabase
          .from('product_images')
          .select('product_id, image_url, sort_order')
          .in(
            'product_id',
            rawProducts.map((p) => p.id),
          )
          .order('sort_order', { ascending: true });

        const thumbByProduct = new Map<string, string>();
        (imgRows ?? []).forEach((img: { product_id: string; image_url: string }) => {
          if (!thumbByProduct.has(img.product_id)) {
            const resolved = resolvePublicImageUrl(img.image_url, 'product-images');
            if (resolved) thumbByProduct.set(img.product_id, resolved);
          }
        });

        setProducts(
          rawProducts.map((p) => ({
            ...p,
            image_url: thumbByProduct.get(p.id) ?? null,
          })),
        );
      } else {
        setProducts([]);
      }
    } catch (err: unknown) {
      if (isMissingTableError(err)) {
        setMigrationMissing(true);
      } else {
        showToast({
          type: 'error',
          title: adminLang === 'bn' ? 'ক্যাম্পেইন লোড ব্যর্থ হয়েছে' : 'Failed to load campaigns',
          description: (err as Error)?.message,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [adminLang, showToast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const productLookup = useMemo(() => {
    const map = new Map<string, CatalogProductOption>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const filteredAvailableProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name_bn.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)),
    );
  }, [products, productSearch]);

  const openModal = (campaign?: CampaignWithProducts) => {
    setErrors({});
    setProductSearch('');
    if (campaign) {
      const startParts = isoToDhakaDateAndTime(campaign.starts_at);
      const endParts = isoToDhakaDateAndTime(campaign.ends_at);
      setEditingCampaign(campaign);
      setLabelBn(campaign.label_bn || '');
      setLabelEn(campaign.label_en || '');
      setTitleBn(campaign.title_bn || '');
      setTitleEn(campaign.title_en || '');
      setDescriptionBn(campaign.description_bn || '');
      setDescriptionEn(campaign.description_en || '');
      setImageUrl(campaign.image_url || '');
      setButtonTextBn(campaign.button_text_bn || '');
      setButtonTextEn(campaign.button_text_en || '');
      setButtonLink(campaign.button_link || '');
      setIsActive(campaign.is_active);
      setStartsDate(startParts.date);
      setStartsTime(startParts.time || '00:00');
      setEndsDate(endParts.date);
      setEndsTime(endParts.time || '23:59');
      setSelectedProductIds(campaign.productIds || []);
    } else {
      setEditingCampaign(null);
      setLabelBn('বিশেষ ক্যাম্পেইন');
      setLabelEn('Special Campaign');
      setTitleBn('');
      setTitleEn('');
      setDescriptionBn('');
      setDescriptionEn('');
      setImageUrl('');
      setButtonTextBn('অফারগুলো দেখুন');
      setButtonTextEn('Shop Deals Now');
      setButtonLink('');
      setIsActive(true);
      setStartsDate('');
      setStartsTime('00:00');
      setEndsDate('');
      setEndsTime('23:59');
      setSelectedProductIds([]);
    }
    setIsModalOpen(true);
  };

  const toggleProductSelection = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const moveSelectedProduct = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedProductIds.length) return;
    setSelectedProductIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSelectedProductDrop = (targetId: string) => {
    if (!dragSelectedProdId || dragSelectedProdId === targetId) return;
    setSelectedProductIds((prev) => {
      const fromIdx = prev.indexOf(dragSelectedProdId);
      const toIdx = prev.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDragSelectedProdId(null);
  };

  const validateForm = (): {
    valid: boolean;
    startsIso: string | null;
    endsIso: string | null;
  } => {
    const nextErrors: FormErrors = {};
    if (!titleBn.trim() && !titleEn.trim()) {
      nextErrors.title = at('campaigns.errTitleRequired');
    }
    if (!validateSafeLink(buttonLink)) {
      nextErrors.buttonLink = at('campaigns.errInvalidLink');
    }
    if (!validateSafeImageUrl(imageUrl)) {
      nextErrors.imageUrl = at('campaigns.errInvalidImageUrl');
    }

    const startsIso = dhakaDateTimeToIso(startsDate, startsTime, '00:00');
    const endsIso = dhakaDateTimeToIso(endsDate, endsTime, '23:59');

    if (startsIso && endsIso && new Date(endsIso).getTime() <= new Date(startsIso).getTime()) {
      nextErrors.endsAt = at('campaigns.errEndBeforeStart');
    }

    setErrors(nextErrors);
    return {
      valid: Object.keys(nextErrors).length === 0,
      startsIso,
      endsIso,
    };
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || migrationMissing || isUploadingImage) return;

    const { valid, startsIso, endsIso } = validateForm();
    if (!valid) return;

    setSaving(true);
    try {
      // Auto-translate missing secondary language values silently when needed
      let finalLabelBn = labelBn.trim();
      let finalLabelEn = labelEn.trim();
      let finalTitleBn = titleBn.trim();
      let finalTitleEn = titleEn.trim();
      let finalDescBn = descriptionBn.trim();
      let finalDescEn = descriptionEn.trim();
      let finalBtnBn = buttonTextBn.trim();
      let finalBtnEn = buttonTextEn.trim();

      const missingToTranslate: Array<{ id: string; text: string; context?: string }> = [];
      const targetLang = adminLang === 'bn' ? 'en' : 'bn';

      if (adminLang === 'bn') {
        if (finalLabelBn && !finalLabelEn) missingToTranslate.push({ id: 'label', text: finalLabelBn, context: 'Small campaign label' });
        if (finalTitleBn && !finalTitleEn) missingToTranslate.push({ id: 'title', text: finalTitleBn, context: 'Campaign headline' });
        if (finalDescBn && !finalDescEn) missingToTranslate.push({ id: 'desc', text: finalDescBn, context: 'Campaign description' });
        if (finalBtnBn && !finalBtnEn) missingToTranslate.push({ id: 'btn', text: finalBtnBn, context: 'CTA button text' });
      } else {
        if (finalLabelEn && !finalLabelBn) missingToTranslate.push({ id: 'label', text: finalLabelEn, context: 'Small campaign label' });
        if (finalTitleEn && !finalTitleBn) missingToTranslate.push({ id: 'title', text: finalTitleEn, context: 'Campaign headline' });
        if (finalDescEn && !finalDescBn) missingToTranslate.push({ id: 'desc', text: finalDescEn, context: 'Campaign description' });
        if (finalBtnEn && !finalBtnBn) missingToTranslate.push({ id: 'btn', text: finalBtnEn, context: 'CTA button text' });
      }

      if (missingToTranslate.length > 0) {
        const translated = await translateBatchFields(missingToTranslate, targetLang);
        if (translated) {
          if (adminLang === 'bn') {
            finalLabelEn = finalLabelEn || translated.label?.translated || '';
            finalTitleEn = finalTitleEn || translated.title?.translated || '';
            finalDescEn = finalDescEn || translated.desc?.translated || '';
            finalBtnEn = finalBtnEn || translated.btn?.translated || '';
          } else {
            finalLabelBn = finalLabelBn || translated.label?.translated || '';
            finalTitleBn = finalTitleBn || translated.title?.translated || '';
            finalDescBn = finalDescBn || translated.desc?.translated || '';
            finalBtnBn = finalBtnBn || translated.btn?.translated || '';
          }
        }
      }

      const payload = {
        label_bn: finalLabelBn || finalLabelEn || null,
        label_en: finalLabelEn || finalLabelBn || null,
        title_bn: finalTitleBn || finalTitleEn,
        title_en: finalTitleEn || finalTitleBn,
        description_bn: finalDescBn || finalDescEn || null,
        description_en: finalDescEn || finalDescBn || null,
        image_url: sanitizePersistedImageUrl(imageUrl, 'site-assets'),
        button_text_bn: finalBtnBn || finalBtnEn || null,
        button_text_en: finalBtnEn || finalBtnBn || null,
        button_link: buttonLink.trim() || null,
        is_active: isActive,
        starts_at: startsIso,
        ends_at: endsIso,
        sort_order: editingCampaign ? editingCampaign.sort_order : campaigns.length,
        ...(editingCampaign ? {} : { is_demo: false }),
      };

      let savedCampaignId = editingCampaign?.id ?? '';

      if (editingCampaign) {
        const { error: updErr } = await supabase
          .from('campaigns')
          .update(payload)
          .eq('id', editingCampaign.id);
        if (updErr) {
          if (
            updErr.message.includes('column "title"') ||
            updErr.message.includes('not-null') ||
            (updErr as { code?: string }).code === '23502'
          ) {
            const fallbackPayload = {
              ...payload,
              title: finalTitleEn || finalTitleBn || 'Special Campaign',
              description: finalDescEn || finalDescBn || null,
              button_text: finalBtnEn || finalBtnBn || 'এখনই কিনুন',
            };
            const { error: retryErr } = await supabase
              .from('campaigns')
              .update(fallbackPayload)
              .eq('id', editingCampaign.id);
            if (retryErr) throw retryErr;
          } else {
            throw updErr;
          }
        }
      } else {
        const { data: insData, error: insErr } = await supabase
          .from('campaigns')
          .insert(payload)
          .select('id')
          .single();
        if (insErr) {
          if (
            insErr.message.includes('column "title"') ||
            insErr.message.includes('not-null') ||
            (insErr as { code?: string }).code === '23502'
          ) {
            const fallbackPayload = {
              ...payload,
              title: finalTitleEn || finalTitleBn || 'Special Campaign',
              description: finalDescEn || finalDescBn || null,
              button_text: finalBtnEn || finalBtnBn || 'এখনই কিনুন',
            };
            const { data: retryData, error: retryErr } = await supabase
              .from('campaigns')
              .insert(fallbackPayload)
              .select('id')
              .single();
            if (retryErr) throw retryErr;
            savedCampaignId = (retryData as { id: string }).id;
          } else {
            throw insErr;
          }
        } else {
          savedCampaignId = (insData as { id: string }).id;
        }
      }

      // Replace linked campaign products cleanly
      if (savedCampaignId) {
        const { error: delLinkErr } = await supabase
          .from('campaign_products')
          .delete()
          .eq('campaign_id', savedCampaignId);
        if (delLinkErr) throw delLinkErr;

        if (selectedProductIds.length > 0) {
          const linkRows = selectedProductIds.map((pid, idx) => ({
            campaign_id: savedCampaignId,
            product_id: pid,
            sort_order: idx,
          }));
          const { error: insLinkErr } = await supabase
            .from('campaign_products')
            .insert(linkRows);
          if (insLinkErr) throw insLinkErr;
        }
      }

      clearHomeCache();
      await logActivity(
        editingCampaign ? 'UPDATE_CAMPAIGN' : 'CREATE_CAMPAIGN',
        'campaigns',
        savedCampaignId || null,
        {
          title_bn: payload.title_bn,
          title_en: payload.title_en,
          product_count: selectedProductIds.length,
        },
      );

      showToast({
        type: 'success',
        title: editingCampaign ? at('campaigns.toastUpdated') : at('campaigns.toastCreated'),
      });
      setIsModalOpen(false);
      void fetchData();
    } catch (err: unknown) {
      if (isMissingTableError(err)) {
        setMigrationMissing(true);
        setIsModalOpen(false);
      } else {
        showToast({
          type: 'error',
          title: adminLang === 'bn' ? 'সেভ করতে সমস্যা হয়েছে' : 'Save failed',
          description: (err as Error)?.message,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleActive = async (campaign: CampaignWithProducts) => {
    if (!supabase) return;
    const next = !campaign.is_active;
    try {
      const { error } = await supabase
        .from('campaigns')
        .update({ is_active: next })
        .eq('id', campaign.id);
      if (error) throw error;
      clearHomeCache();
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaign.id ? { ...c, is_active: next } : c)),
      );
      showToast({ type: 'success', title: at('campaigns.toastToggled') });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'আপডেট ব্যর্থ হয়েছে' : 'Update failed',
        description: (err as Error)?.message,
      });
    }
  };

  const handleDeleteCampaign = async () => {
    if (!supabase || !deleteCandidate) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase.from('campaigns').delete().eq('id', deleteCandidate.id);
      if (error) throw error;
      clearHomeCache();
      await logActivity('DELETE_CAMPAIGN', 'campaigns', deleteCandidate.id, {
        title_bn: deleteCandidate.title_bn,
      });
      setCampaigns((prev) => prev.filter((c) => c.id !== deleteCandidate.id));
      showToast({ type: 'success', title: at('campaigns.toastDeleted') });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'ডিলিট ব্যর্থ হয়েছে' : 'Delete failed',
        description: (err as Error)?.message,
      });
    } finally {
      setIsDeleting(false);
      setDeleteCandidate(null);
    }
  };

  const persistCampaignOrder = async (ordered: CampaignWithProducts[]) => {
    if (!supabase) return;
    const client = supabase;
    const prev = campaigns;
    const normalized = ordered.map((c, idx) => ({ ...c, sort_order: idx }));
    setCampaigns(normalized);

    try {
      const updates = normalized.map((c) =>
        client.from('campaigns').update({ sort_order: c.sort_order }).eq('id', c.id),
      );
      const results = await Promise.all(updates);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;

      clearHomeCache();
      showToast({ type: 'success', title: at('campaigns.toastReordered') });
    } catch (err: unknown) {
      setCampaigns(prev);
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'ক্রম পরিবর্তন ব্যর্থ হয়েছে' : 'Reorder failed',
        description: (err as Error)?.message,
      });
    }
  };

  const handleMoveCampaign = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= campaigns.length) return;
    const next = [...campaigns];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    await persistCampaignOrder(next);
  };

  const handleCampaignDrop = async (targetId: string) => {
    if (!dragCampaignId || dragCampaignId === targetId) return;
    const fromIdx = campaigns.findIndex((c) => c.id === dragCampaignId);
    const toIdx = campaigns.findIndex((c) => c.id === targetId);
    setDragCampaignId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...campaigns];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await persistCampaignOrder(next);
  };

  const getCampaignStatusBadge = (c: CampaignWithProducts) => {
    const now = Date.now();
    if (!c.is_active) {
      return (
        <span className="inline-flex items-center rounded-full bg-slate-200 dark:bg-slate-700/70 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
          {at('campaigns.statusInactive')}
        </span>
      );
    }
    if (c.starts_at && now < new Date(c.starts_at).getTime()) {
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
          {at('campaigns.statusScheduled')}
        </span>
      );
    }
    if (c.ends_at && now > new Date(c.ends_at).getTime()) {
      return (
        <span className="inline-flex items-center rounded-full bg-rose-100 dark:bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
          {at('campaigns.statusExpired')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
        {at('campaigns.statusActive')}
      </span>
    );
  };

  const renderDateWindow = (c: CampaignWithProducts) => {
    if (!c.starts_at && !c.ends_at) {
      return <span>{at('campaigns.alwaysActive')}</span>;
    }
    const startStr = c.starts_at ? formatAdminNumericDate(c.starts_at, adminLang, false) : '';
    const endStr = c.ends_at ? formatAdminNumericDate(c.ends_at, adminLang, false) : '';
    if (startStr && endStr) {
      return (
        <span className="tabular-nums">
          {startStr} — {endStr}
        </span>
      );
    }
    if (startStr) {
      return (
        <span className="tabular-nums">
          {at('campaigns.startsFrom', { date: startStr })}
        </span>
      );
    }
    return (
      <span className="tabular-nums">
        {at('campaigns.endsOn', { date: endStr })}
      </span>
    );
  };

  const startsPreviewValue = startsDate ? `${startsDate}T${startsTime || '00:00'}` : '';
  const endsPreviewValue = endsDate ? `${endsDate}T${endsTime || '23:59'}` : '';

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
            {at('campaigns.title')}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('campaigns.subtitle')}
          </p>
        </div>

        <Button
          size="sm"
          disabled={migrationMissing}
          onClick={() => openModal()}
          className="gap-1.5 bg-[#F47125] text-white hover:bg-[#e05e13]"
        >
          <Plus className="h-4 w-4" />
          {at('campaigns.addNew')}
        </Button>
      </div>

      {/* Missing SQL Migration Notice */}
      {migrationMissing && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-5 flex items-start gap-3.5">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 space-y-3">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                {at('campaigns.migrationTitle')}
              </h2>
              <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200/90">
                {at('campaigns.migrationDesc')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFixGuide((prev) => !prev)}
                aria-expanded={showFixGuide}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 dark:border-amber-400/40 bg-white/80 dark:bg-amber-950/40 px-3 py-1.5 text-xs font-bold text-amber-950 dark:text-amber-100 hover:bg-white dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
              >
                {showFixGuide ? at('campaigns.howToFixHide') : at('campaigns.howToFixBtn')}
                {showFixGuide ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void fetchData()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F47125] hover:bg-[#e05e13] px-3 py-1.5 text-xs font-bold text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
                {at('campaigns.refreshCheckBtn')}
              </button>
            </div>

            {showFixGuide && (
              <ol className="list-decimal list-inside space-y-1.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-white/85 dark:bg-[#0E1729]/80 p-3.5 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                <li>{at('campaigns.howToFixStep1')}</li>
                <li>{at('campaigns.howToFixStep2')}</li>
                <li>{at('campaigns.howToFixStep3')}</li>
                <li>{at('campaigns.howToFixStep4')}</li>
              </ol>
            )}
          </div>
        </div>
      )}

      {/* Priority Hint */}
      {!migrationMissing && campaigns.length > 0 && (
        <div className="rounded-xl border border-[#F47125]/25 dark:border-[#F47125]/35 bg-[#FFF4EC] dark:bg-[#F47125]/10 px-4 py-2.5 text-xs font-medium text-[#0F1A2C] dark:text-slate-200">
          {at('campaigns.priorityHint')}
        </div>
      )}

      {/* List / Empty State */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Spinner size="lg" className="text-[#F47125]" />
        </div>
      ) : !migrationMissing && campaigns.length === 0 ? (
        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33]">
          <AdminEmptyState
            icon={<Megaphone className="h-6 w-6 text-[#F47125]" />}
            title={at('campaigns.noneTitle')}
            description={at('campaigns.noneDesc')}
            action={{
              label: at('campaigns.addFirst'),
              onClick: () => openModal(),
              icon: <Plus className="h-4 w-4" />,
            }}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c, idx) => {
            const thumb = resolvePublicImageUrl(c.image_url, 'site-assets');
            const labelText = tAdminField(c, 'label');
            const titleText = tAdminField(c, 'title');
            const descText = tAdminField(c, 'description');

            return (
              <div
                key={c.id}
                draggable
                onDragStart={() => setDragCampaignId(c.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleCampaignDrop(c.id)}
                onDragEnd={() => setDragCampaignId(null)}
                className={cn(
                  'rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-4 shadow-xs transition-all',
                  dragCampaignId === c.id && 'opacity-60 ring-2 ring-[#F47125]/40',
                )}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  {/* Left: Drag Handle + Thumbnail + Details */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      title={at('campaigns.priorityHint')}
                      aria-label="Drag to reorder"
                      className="mt-2 hidden sm:inline-flex text-slate-400 hover:text-[#0F1A2C] dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="h-4 w-4" />
                    </button>

                    <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#2D4063] bg-[#EEF3FA] dark:bg-[#0E1729] flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={titleText}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Megaphone className="h-6 w-6 text-[#17263E]/40 dark:text-slate-500" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                          #{idx + 1}
                        </span>
                        {labelText && (
                          <span className="rounded-md bg-[#FFF4EC] dark:bg-[#F47125]/15 px-2 py-0.5 text-[11px] font-bold text-[#D95F18] dark:text-[#FF9458]">
                            {labelText}
                          </span>
                        )}
                        {getCampaignStatusBadge(c)}
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#0F1A2C] dark:text-slate-100 truncate">
                        {titleText}
                      </h3>

                      {descText && (
                        <p className="text-xs text-[#475569] dark:text-[#B8C5D8] line-clamp-1">
                          {descText}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-[#475569] dark:text-[#B8C5D8]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#F47125]" />
                          {renderDateWindow(c)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#17263E] dark:text-slate-300" />
                          {c.productIds.length > 0
                            ? at('campaigns.linkedProductsCount', { count: c.productIds.length })
                            : at('campaigns.noProductsLinked')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Quick Toggle + Reorder + Edit + Delete */}
                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[#E2E8F0] dark:border-[#23334F] shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleQuickToggleActive(c)}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer',
                        c.is_active
                          ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                          : 'bg-slate-500 hover:bg-slate-600 text-white',
                      )}
                    >
                      {c.is_active ? at('campaigns.statusActive') : at('campaigns.statusInactive')}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void handleMoveCampaign(idx, -1)}
                        aria-label={at('campaigns.moveUp')}
                        title={at('campaigns.moveUp')}
                        className="p-2 text-[#5B6577] dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-white rounded-lg disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === campaigns.length - 1}
                        onClick={() => void handleMoveCampaign(idx, 1)}
                        aria-label={at('campaigns.moveDown')}
                        title={at('campaigns.moveDown')}
                        className="p-2 text-[#5B6577] dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-white rounded-lg disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(c)}
                        aria-label={at('campaigns.editBtn')}
                        title={at('campaigns.editBtn')}
                        className="p-2 text-[#5B6577] dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-white rounded-lg cursor-pointer"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCandidate(c)}
                        aria-label={at('campaigns.deleteBtn')}
                        title={at('campaigns.deleteBtn')}
                        className="p-2 text-[#5B6577] dark:text-slate-300 hover:bg-red-50 dark:hover:bg-rose-500/15 hover:text-red-600 dark:hover:text-rose-400 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-3 sm:p-4">
          <form
            onSubmit={handleSaveCampaign}
            className="w-full max-w-3xl rounded-2xl border border-[#CBD5E1] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 sm:p-6 shadow-xl space-y-5 max-h-[92vh] overflow-y-auto admin-scrollbar"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#0F1A2C] dark:text-slate-100">
                {editingCampaign ? at('campaigns.editTitle') : at('campaigns.createTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label={at('common.cancel')}
                className="rounded-lg p-1 text-gray-400 hover:bg-slate-100 hover:text-gray-600 dark:text-slate-400 dark:hover:bg-[#182640] dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Small Label / Tag */}
            <AutoTranslateField
              label={at('campaigns.labelField')}
              optional
              tip={at('campaigns.labelTip')}
              example={at('campaigns.labelExample')}
              valueBn={labelBn}
              valueEn={labelEn}
              onChangeBn={setLabelBn}
              onChangeEn={setLabelEn}
              placeholderBn="বিশেষ ক্যাম্পেইন"
              placeholderEn="Special Campaign"
            />

            {/* Campaign Title (Required) */}
            <AutoTranslateField
              label={at('campaigns.titleField')}
              required
              tip={at('campaigns.titleTip')}
              whatToWrite={at('campaigns.titleWhatToWrite')}
              example={at('campaigns.titleExample')}
              valueBn={titleBn}
              valueEn={titleEn}
              onChangeBn={(v) => {
                setTitleBn(v);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              onChangeEn={(v) => {
                setTitleEn(v);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholderBn="সারা দেশে ফ্রি ডেলিভারি উপভোগ করুন"
              placeholderEn="Unlock Free Nationwide Delivery"
              error={errors.title}
            />

            {/* Description */}
            <AutoTranslateField
              label={at('campaigns.descField')}
              optional
              multiline
              rows={3}
              tip={at('campaigns.descTip')}
              example={at('campaigns.descExample')}
              valueBn={descriptionBn}
              valueEn={descriptionEn}
              onChangeBn={setDescriptionBn}
              onChangeEn={setDescriptionEn}
              placeholderBn="৳৩,০০০ বা তার বেশি অর্ডারে ঢাকার ভেতরে ২৪-৪৮ ঘণ্টা ও সারা দেশে দ্রুত ডেলিভারি একদম ফ্রি।"
              placeholderEn="Order ৳3,000 or more and enjoy free express delivery across Dhaka and all 64 districts."
            />

            {/* Campaign Image Uploader + Direct URL */}
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-4">
              <div>
                <AdminFieldLabel
                  label={at('campaigns.imageField')}
                  optional
                  tip={at('campaigns.imageTip')}
                />
                <ImageUploader
                  bucket="site-assets"
                  value={imageUrl}
                  onChange={(val) => {
                    const nextUrl = Array.isArray(val) ? val[0] || '' : val || '';
                    setImageUrl(nextUrl);
                    if (errors.imageUrl) setErrors((prev) => ({ ...prev, imageUrl: undefined }));
                  }}
                  onUploadingChange={setIsUploadingImage}
                  maxImages={1}
                />
              </div>

              <AdminFieldWrapper
                label={at('campaigns.imageDirectUrl')}
                optional
                hint={at('campaigns.imageDirectUrlHint')}
                error={errors.imageUrl}
              >
                <Input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (errors.imageUrl) setErrors((prev) => ({ ...prev, imageUrl: undefined }));
                  }}
                  placeholder="https://example.com/campaign-banner.webp"
                  className="text-xs font-mono"
                />
              </AdminFieldWrapper>
            </div>

            {/* Button Text + Destination Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <AutoTranslateField
                label={at('campaigns.buttonTextField')}
                optional
                tip={at('campaigns.buttonTextTip')}
                example={at('campaigns.buttonTextExample')}
                valueBn={buttonTextBn}
                valueEn={buttonTextEn}
                onChangeBn={setButtonTextBn}
                onChangeEn={setButtonTextEn}
                placeholderBn="অফারগুলো দেখুন"
                placeholderEn="Shop Deals Now"
              />

              <AdminFieldWrapper
                label={at('campaigns.buttonLinkField')}
                optional
                tip={at('campaigns.buttonLinkTip')}
                example={at('campaigns.buttonLinkExample')}
                error={errors.buttonLink}
              >
                <Input
                  type="text"
                  value={buttonLink}
                  onChange={(e) => {
                    setButtonLink(e.target.value);
                    if (errors.buttonLink) setErrors((prev) => ({ ...prev, buttonLink: undefined }));
                  }}
                  placeholder="/shop?on_sale=true"
                  className="text-xs font-mono"
                />
              </AdminFieldWrapper>
            </div>

            {/* Schedule Start / End Dates + Active Toggle */}
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <AdminFieldLabel
                    label={at('campaigns.startsAtField')}
                    optional
                    tip={at('campaigns.startsAtTip')}
                  />
                  <div className="flex items-center gap-2">
                    <AdminDateInput
                      value={startsDate}
                      onChange={(v) => {
                        setStartsDate(v);
                        if (errors.endsAt) setErrors((prev) => ({ ...prev, endsAt: undefined }));
                      }}
                      allowClear
                      aria-label={at('campaigns.startsAtField')}
                    />
                    <input
                      type="time"
                      value={startsTime}
                      disabled={!startsDate}
                      onChange={(e) => setStartsTime(e.target.value || '00:00')}
                      aria-label={at('campaigns.timeOptional')}
                      className="h-10 rounded-[10px] border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 disabled:opacity-50"
                    />
                  </div>
                  <AdminDateTimePreview value={startsPreviewValue} />
                </div>

                <div>
                  <AdminFieldLabel
                    label={at('campaigns.endsAtField')}
                    optional
                    tip={at('campaigns.endsAtTip')}
                  />
                  <div className="flex items-center gap-2">
                    <AdminDateInput
                      value={endsDate}
                      onChange={(v) => {
                        setEndsDate(v);
                        if (errors.endsAt) setErrors((prev) => ({ ...prev, endsAt: undefined }));
                      }}
                      allowClear
                      aria-label={at('campaigns.endsAtField')}
                    />
                    <input
                      type="time"
                      value={endsTime}
                      disabled={!endsDate}
                      onChange={(e) => {
                        setEndsTime(e.target.value || '23:59');
                        if (errors.endsAt) setErrors((prev) => ({ ...prev, endsAt: undefined }));
                      }}
                      aria-label={at('campaigns.timeOptional')}
                      className="h-10 rounded-[10px] border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 disabled:opacity-50"
                    />
                  </div>
                  <AdminDateTimePreview value={endsPreviewValue} />
                  <AdminFieldError error={errors.endsAt} />
                </div>
              </div>

              <div className="pt-1 flex items-center gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded text-[#F47125] focus:ring-[#F47125]"
                  />
                  <span>{at('campaigns.activeToggle')}</span>
                </label>
                <AdminFieldLabel
                  label=""
                  tip={at('campaigns.activeTip')}
                  className="mb-0 inline-flex"
                />
              </div>
            </div>

            {/* Product Selector + Reorder */}
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-4">
              <AdminFieldLabel
                label={at('campaigns.productsField')}
                optional
                tip={at('campaigns.productsTip')}
              />

              {/* Selected Products List (with Drag & Up/Down Reorder) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
                  <span>{at('campaigns.selectedProductsLabel')}</span>
                  <span>
                    {selectedProductIds.length > 0
                      ? at('campaigns.linkedProductsCount', { count: selectedProductIds.length })
                      : at('campaigns.noProductsLinked')}
                  </span>
                </div>

                {selectedProductIds.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] px-3 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {at('campaigns.noProductsSelected')}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto admin-scrollbar pr-1">
                    {selectedProductIds.map((pid, idx) => {
                      const prod = productLookup.get(pid);
                      if (!prod) return null;
                      const displayPrice =
                        prod.sale_price !== null && prod.sale_price < prod.price
                          ? prod.sale_price
                          : prod.price;

                      return (
                        <div
                          key={pid}
                          draggable
                          onDragStart={() => setDragSelectedProdId(pid)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleSelectedProductDrop(pid)}
                          onDragEnd={() => setDragSelectedProdId(null)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="h-3.5 w-3.5 text-slate-400 cursor-grab shrink-0" />
                            <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8] shrink-0">
                              {idx + 1}.
                            </span>
                            {prod.image_url ? (
                              <img
                                src={prod.image_url}
                                alt={tAdminField(prod, 'name')}
                                className="h-8 w-8 rounded object-cover shrink-0 bg-slate-100"
                              />
                            ) : (
                              <div className="h-8 w-8 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                <Package className="h-4 w-4 text-slate-400" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#0F1A2C] dark:text-slate-100 truncate">
                                {tAdminField(prod, 'name')}
                              </div>
                              <div className="text-[11px] text-[#C2410C] dark:text-[#FF9458] font-bold">
                                {formatPrice(displayPrice, adminLang)}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSelectedProduct(idx, -1)}
                              aria-label={at('campaigns.moveUp')}
                              className="p-1 text-slate-400 hover:text-[#0F1A2C] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === selectedProductIds.length - 1}
                              onClick={() => moveSelectedProduct(idx, 1)}
                              aria-label={at('campaigns.moveDown')}
                              className="p-1 text-slate-400 hover:text-[#0F1A2C] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleProductSelection(pid)}
                              aria-label={at('campaigns.removeProduct')}
                              className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Search & Available Products Catalog */}
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#23334F]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder={at('campaigns.productsSearchPlaceholder')}
                    className="pl-8 text-xs"
                  />
                </div>

                <div className="text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
                  {at('campaigns.allProductsLabel')} ({filteredAvailableProducts.length})
                </div>

                <div className="max-h-52 overflow-y-auto admin-scrollbar space-y-1.5 pr-1">
                  {filteredAvailableProducts.map((prod) => {
                    const isSelected = selectedProductIds.includes(prod.id);
                    const displayPrice =
                      prod.sale_price !== null && prod.sale_price < prod.price
                        ? prod.sale_price
                        : prod.price;

                    return (
                      <div
                        key={prod.id}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors',
                          isSelected
                            ? 'border-[#F47125]/50 bg-[#FFF4EC] dark:bg-[#F47125]/10'
                            : 'border-[#E2E8F0] dark:border-[#2D4063] bg-white dark:bg-[#131E33]',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {prod.image_url ? (
                            <img
                              src={prod.image_url}
                              alt={tAdminField(prod, 'name')}
                              className="h-8 w-8 rounded object-cover shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                              <Package className="h-4 w-4 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0F1A2C] dark:text-slate-100 truncate">
                              {tAdminField(prod, 'name')}
                            </div>
                            <div className="text-[11px] text-[#475569] dark:text-[#B8C5D8]">
                              {formatPrice(displayPrice, adminLang)}
                              {prod.sku ? ` · ${prod.sku}` : ''}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleProductSelection(prod.id)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors shrink-0 cursor-pointer',
                            isSelected
                              ? 'bg-[#F47125] text-white'
                              : 'border border-[#CBD5E1] dark:border-[#2D4063] text-[#0F1A2C] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#182640]',
                          )}
                        >
                          {isSelected ? (
                            <>
                              <Check className="h-3 w-3" />
                              {at('campaigns.addedProduct')}
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" />
                              {at('campaigns.addProduct')}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-[#CBD5E1] dark:border-[#2D4063]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                {at('common.cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving || isUploadingImage}
                className="bg-[#F47125] text-white hover:bg-[#e05e13]"
              >
                {saving
                  ? at('common.saving')
                  : editingCampaign
                  ? at('campaigns.updateBtn')
                  : at('campaigns.saveBtn')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete */}
      {deleteCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('campaigns.deleteTitle')}
          message={at('campaigns.deleteMsg')}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteCampaign()}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </div>
  );
};
