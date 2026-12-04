import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Tag, Check, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { invalidateBrandCache } from '../../lib/categoryCache';
import { insertOrUpdateWithOptionalIsDemo } from '../../lib/demoIsolation';
import { sanitizePersistedImageUrl } from '../../lib/imageUrls';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { clearHomeCache } from '../HomePage';
import { Brand } from '../../types/database';

export const AdminBrandsPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { at } = useAdminLanguage();
  const { showToast } = useToast();

  const [brands, setBrands] = useState<Brand[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Delete State
  const [deleteCandidate, setDeleteCandidate] = useState<Brand | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        supabase.from('brands').select('*').order('name'),
        supabase.from('products').select('*'),
      ]);

      if (bRes.error) throw bRes.error;
      setBrands((bRes.data || []) as Brand[]);

      const counts: Record<string, number> = {};
      if (pRes.data) {
        (pRes.data as Array<{ brand_id: string | null; is_archived?: boolean }>).forEach((p) => {
          if (!p.is_archived && p.brand_id) counts[p.brand_id] = (counts[p.brand_id] || 0) + 1;
        });
      }
      setProductCounts(counts);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load brands', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const openModal = (brand?: Brand) => {
    if (brand) {
      setEditingBrand(brand);
      setName(brand.name);
      setSlug(brand.slug);
      setLogoUrl(brand.logo_url || '');
      setIsActive(brand.is_active);
    } else {
      setEditingBrand(null);
      setName('');
      setSlug('');
      setLogoUrl('');
      setIsActive(true);
    }
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingBrand) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!name.trim()) {
      showToast({ type: 'error', title: 'Brand name is required' });
      return;
    }

    setSaving(true);
    try {
      const finalSlug =
        slug.trim() ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');

      const payload = {
        name: name.trim(),
        slug: finalSlug,
        logo_url: sanitizePersistedImageUrl(logoUrl, 'site-assets'),
        is_active: isActive,
      };

      const client = supabase;
      if (editingBrand) {
        const { error } = await client.from('brands').update(payload).eq('id', editingBrand.id);
        if (error) throw error;
      } else {
        const { error } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
          client
            .from('brands')
            .insert({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) }),
        );
        if (error) throw error;
      }

      invalidateBrandCache();
      clearHomeCache();
      showToast({
        type: 'success',
        title: editingBrand ? 'Brand Updated' : 'Brand Created',
      });
      setIsModalOpen(false);
      void fetchData();
      await logActivity(
        editingBrand ? 'UPDATE_BRAND' : 'CREATE_BRAND',
        'brands',
        editingBrand?.id || null,
        { name }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBrand = async () => {
    if (!supabase || !deleteCandidate) return;

    const count = productCounts[deleteCandidate.id] || 0;
    if (count > 0) {
      showToast({
        type: 'error',
        title: 'Cannot Delete Brand',
        description: `This brand is assigned to ${count} product(s). Please reassign them first.`,
      });
      setDeleteCandidate(null);
      return;
    }

    setIsDeleting(true);
    try {
      const { error } = await supabase.from('brands').delete().eq('id', deleteCandidate.id);
      if (error) throw error;
      invalidateBrandCache();
      clearHomeCache();
      showToast({ type: 'success', title: 'Brand deleted' });
      setBrands((prev) => prev.filter((b) => b.id !== deleteCandidate.id));
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setIsDeleting(false);
      setDeleteCandidate(null);
    }
  };

  const visibleBrands = brands.filter((b) => showArchived || !b.is_archived);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('brands.title')}</h1>
          <p className="mt-0.5 text-sm text-[#475569] dark:text-[#B8C5D8]">{at('brands.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-[#CBD5E1] dark:border-[#2D4063] text-[#F47125]"
            />
            <span>{at('common.showArchived')}</span>
          </label>
          <Button
            size="sm"
            onClick={() => openModal()}
            className="gap-1.5 min-h-[40px] sm:min-h-0 bg-[#F47125] text-white hover:bg-[#e05e13]"
          >
            <Plus className="h-4 w-4" />
            {at('brands.add')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <div className="col-span-full flex h-48 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : visibleBrands.length === 0 ? (
          <div className="col-span-full">
            <AdminEmptyState
              icon={<Tag className="h-6 w-6" />}
              title={at('brands.noneFound')}
              description={at('brands.emptyDesc')}
              action={
                <Button
                  size="sm"
                  onClick={() => openModal()}
                  className="gap-1.5 bg-[#F47125] text-white hover:bg-[#D95F18]"
                >
                  <Plus className="h-4 w-4" />
                  {at('brands.add')}
                </Button>
              }
            />
          </div>
        ) : (
          visibleBrands.map((b) => {
            const count = productCounts[b.id] || 0;
            return (
              <div
                key={b.id}
                className={`flex flex-col justify-between rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs ${
                  b.is_archived ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-gray-50 dark:bg-[#0E1729] flex items-center justify-center p-1">
                    {b.logo_url ? (
                      <img src={b.logo_url} alt={b.name} className="h-full w-full object-contain" />
                    ) : (
                      <Tag className="h-5 w-5 text-gray-400 dark:text-slate-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate font-bold text-[#0F1A2C] dark:text-slate-100">{b.name}</h3>
                      {b.is_archived && (
                        <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[9px] font-bold text-slate-700 dark:text-slate-200">
                          {at('common.archivedBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-gray-400 dark:text-slate-500">/{b.slug}</p>
                    <span className="text-[10px] text-[#5B6577] dark:text-slate-300 bg-gray-100 dark:bg-[#182640] px-1.5 py-0.2 rounded mt-1 inline-block">
                      {at('categories.productCount', { count })}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-1 border-t border-[#F1F3F5] dark:border-[#1E2E4A] pt-3">
                  <button
                    onClick={() => openModal(b)}
                    className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteCandidate(b)}
                    className="rounded p-1 text-[#5B6577] dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveBrand}
            className="w-full max-w-md rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                {editingBrand ? at('brands.edit') : at('brands.add')}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <AdminFieldWrapper
              label={at('brands.nameOnlyLabel')}
              required
              hint={at('brands.nameHint')}
            >
              <Input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. SoundWave, Baseus, Anker"
                required
                className="text-xs font-bold"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label="URL Slug"
              optional
              hint={at('brands.slugHint')}
            >
              <Input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. soundwave"
                className="text-xs font-mono"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('brands.logoLabel')}
              optional
              hint={at('brands.logoHint')}
            >
              <ImageUploader
                bucket="brands"
                images={logoUrl ? [logoUrl] : []}
                onChange={(imgs) => setLogoUrl(Array.isArray(imgs) ? imgs[0] || '' : imgs || '')}
                maxImages={1}
              />
            </AdminFieldWrapper>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-200 pt-1">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded text-[#F47125]"
              />
              <span>{at('common.active')}</span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E1E4EA] dark:border-[#23334F]">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                {at('common.cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="bg-[#F47125] text-white hover:bg-[#e05e13]"
              >
                {saving ? at('common.saving') : at('brands.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {deleteCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('brands.deleteTitle')}
          message={`${deleteCandidate.name} — ${at('common.confirmProceed')}`}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteBrand()}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </div>
  );
};
