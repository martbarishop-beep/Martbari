import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  FolderTree,
  Image as ImageIcon,
  Check,
  X,
  AlertTriangle,
  Folder,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { invalidateCategoryCache } from '../../lib/categoryCache';
import { insertOrUpdateWithOptionalIsDemo } from '../../lib/demoIsolation';
import { resolvePublicImageUrl, sanitizePersistedImageUrl } from '../../lib/imageUrls';
import { CATEGORY_DEMO_IMAGES } from '../../config/demoImages';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { BilingualField } from '../../components/admin/BilingualField';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { clearHomeCache } from '../HomePage';
import { Category } from '../../types/database';

export const AdminCategoriesPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { at, tAdminField } = useAdminLanguage();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);
  const [seoTitleBn, setSeoTitleBn] = useState('');
  const [seoTitleEn, setSeoTitleEn] = useState('');
  const [seoDescBn, setSeoDescBn] = useState('');
  const [seoDescEn, setSeoDescEn] = useState('');

  // Delete State
  const [deleteCandidate, setDeleteCandidate] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order', { ascending: true }),
        supabase.from('products').select('*'),
      ]);

      if (catRes.error) throw catRes.error;
      const cats = (catRes.data || []) as Category[];
      setCategories(cats);

      // Count active/non-archived products per category
      const counts: Record<string, number> = {};
      if (prodRes.data) {
        (prodRes.data as Array<{ category_id: string | null; is_archived?: boolean }>).forEach((p) => {
          if (!p.is_archived && p.category_id) {
            counts[p.category_id] = (counts[p.category_id] || 0) + 1;
          }
        });
      }
      setProductCounts(counts);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load categories', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  // Open Add/Edit Modal
  const openModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setNameBn(category.name_bn);
      setNameEn(category.name_en);
      setSlug(category.slug);
      setParentId(category.parent_id || '');
      setImageUrl(category.image_url || '');
      setSortOrder(category.sort_order || 0);
      setIsActive(category.is_active);
      setSeoTitleBn(category.seo_title_bn || '');
      setSeoTitleEn(category.seo_title_en || '');
      setSeoDescBn(category.seo_desc_bn || '');
      setSeoDescEn(category.seo_desc_en || '');
    } else {
      setEditingCategory(null);
      setNameBn('');
      setNameEn('');
      setSlug('');
      setParentId('');
      setImageUrl('');
      setSortOrder(categories.length);
      setIsActive(true);
      setSeoTitleBn('');
      setSeoTitleEn('');
      setSeoDescBn('');
      setSeoDescEn('');
    }
    setIsModalOpen(true);
  };

  const handleNameEnChange = (val: string) => {
    setNameEn(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  };

  // Save Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const trimmedEn = nameEn.trim();
    const trimmedBn = nameBn.trim();

    if (!trimmedEn && !trimmedBn) {
      showToast({ type: 'error', title: 'Category name is required' });
      return;
    }

    setSaving(true);
    try {
      const resolvedEn = trimmedEn || trimmedBn;
      const resolvedBn = trimmedBn || trimmedEn;
      const slugBase = resolvedEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const finalSlug = slug.trim() || slugBase || `category-${Date.now()}`;
      const trimmedImageUrl = sanitizePersistedImageUrl(imageUrl, 'category-images');

      const payload = {
        name_en: resolvedEn,
        name_bn: resolvedBn,
        slug: finalSlug,
        parent_id: parentId || null,
        image_url: trimmedImageUrl,
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
        seo_title_en: seoTitleEn.trim() || null,
        seo_title_bn: seoTitleBn.trim() || null,
        seo_desc_en: seoDescEn.trim() || null,
        seo_desc_bn: seoDescBn.trim() || null,
      };

      const demoImageSet = new Set<string>(Object.values(CATEGORY_DEMO_IMAGES));
      const hasCustomIcon = Boolean(trimmedImageUrl && !demoImageSet.has(trimmedImageUrl));

      const client = supabase;
      if (editingCategory) {
        if (hasCustomIcon) {
          const { error } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
            client
              .from('categories')
              .update({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) })
              .eq('id', editingCategory.id),
          );
          if (error) throw error;
        } else {
          const { error } = await client
            .from('categories')
            .update(payload)
            .eq('id', editingCategory.id);
          if (error) throw error;
        }
      } else {
        const { error } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
          client
            .from('categories')
            .insert({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) }),
        );
        if (error) throw error;
      }

      invalidateCategoryCache();
      clearHomeCache();
      showToast({
        type: 'success',
        title: editingCategory ? 'Category Updated' : 'Category Created',
      });
      setIsModalOpen(false);
      void fetchData();
      await logActivity(
        editingCategory ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY',
        'categories',
        editingCategory?.id || null,
        { name: resolvedEn }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSaving(false);
    }
  };

  // Delete Category Check
  const handleDeleteCategory = async () => {
    if (!supabase || !deleteCandidate) return;

    const count = productCounts[deleteCandidate.id] || 0;
    if (count > 0) {
      showToast({
        type: 'error',
        title: 'Cannot Delete Category',
        description: `This category has ${count} assigned product(s). Please reassign or delete the products first.`,
      });
      setDeleteCandidate(null);
      return;
    }

    setIsDeleting(true);
    try {
      const { error } = await supabase.from('categories').delete().eq('id', deleteCandidate.id);
      if (error) throw error;

      invalidateCategoryCache();
      clearHomeCache();
      showToast({ type: 'success', title: 'Category Deleted' });
      setCategories((prev) => prev.filter((c) => c.id !== deleteCandidate.id));
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setIsDeleting(false);
      setDeleteCandidate(null);
    }
  };

  // Group visible categories into Parents and Subcategories
  const visibleCategories = categories.filter((c) => showArchived || !c.is_archived);
  const parentCategories = visibleCategories.filter((c) => !c.parent_id);
  const subCategoriesByParent: Record<string, Category[]> = {};
  visibleCategories
    .filter((c) => c.parent_id)
    .forEach((sub) => {
      if (sub.parent_id) {
        if (!subCategoriesByParent[sub.parent_id]) {
          subCategoriesByParent[sub.parent_id] = [];
        }
        subCategoriesByParent[sub.parent_id].push(sub);
      }
    });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('categories.title')}</h1>
          <p className="mt-0.5 text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('categories.subtitle')}
          </p>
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
            {at('categories.add')}
          </Button>
        </div>
      </div>

      {/* Categories Tree Grid */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : parentCategories.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={<FolderTree className="h-6 w-6" />}
              title={at('categories.noneFound')}
              description={at('categories.emptyDesc')}
              className="border-none py-10"
              action={
                <Button
                  size="sm"
                  onClick={() => openModal()}
                  className="gap-1.5 bg-[#F47125] text-white hover:bg-[#D95F18]"
                >
                  <Plus className="h-4 w-4" />
                  {at('categories.add')}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E1E4EA] dark:divide-[#1E2E4A]">
            {parentCategories.map((parent) => {
              const subs = subCategoriesByParent[parent.id] || [];
              const pCount = productCounts[parent.id] || 0;

              return (
                <div key={parent.id} className="p-4 sm:p-5">
                  {/* Parent Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-gray-50 dark:bg-[#0E1729] flex items-center justify-center">
                        {resolvePublicImageUrl(parent.image_url, 'category-images') ? (
                          <img
                            src={resolvePublicImageUrl(parent.image_url, 'category-images')}
                            alt={parent.name_en}
                            className="h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <Folder className="h-5 w-5 text-[#F47125]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-[#0F1A2C] dark:text-slate-100">{tAdminField(parent, 'name')}</h3>
                          {parent.is_archived && (
                            <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                              {at('common.archivedBadge')}
                            </span>
                          )}
                          <span className="text-xs text-[#5B6577] dark:text-slate-400">({parent.name_bn === tAdminField(parent, 'name') ? parent.name_en : parent.name_bn})</span>
                          <span className="rounded-full bg-gray-100 dark:bg-[#182640] px-2 py-0.5 text-[10px] font-bold text-[#5B6577] dark:text-slate-300">
                            {at('categories.productCount', { count: pCount })}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-gray-400 dark:text-slate-500">/category/{parent.slug}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openModal(parent)}
                        className="rounded-lg p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                        title="Edit category"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteCandidate(parent)}
                        className="rounded-lg p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        title="Delete category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Child Subcategories */}
                  {subs.length > 0 && (
                    <div className="ml-6 sm:ml-12 mt-3 space-y-2 border-l-2 border-[#E1E4EA] dark:border-[#23334F] pl-4">
                      {subs.map((sub) => {
                        const sCount = productCounts[sub.id] || 0;
                        return (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between rounded-xl bg-gray-50/70 dark:bg-[#0E1729] px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              {resolvePublicImageUrl(sub.image_url, 'category-images') && (
                                <img
                                  src={resolvePublicImageUrl(sub.image_url, 'category-images')}
                                  alt={sub.name_en}
                                  className="h-6 w-6 shrink-0 rounded-md border border-[#E1E4EA] dark:border-[#23334F] bg-white object-contain p-0.5"
                                />
                              )}
                              <span className="font-semibold text-[#0F1A2C] dark:text-slate-100">{tAdminField(sub, 'name')}</span>
                              {sub.is_archived && (
                                <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                                  {at('common.archivedBadge')}
                                </span>
                              )}
                              <span className="text-gray-400 dark:text-slate-400">({sub.name_bn === tAdminField(sub, 'name') ? sub.name_en : sub.name_bn})</span>
                              <span className="text-[10px] text-[#5B6577] dark:text-slate-300 bg-white dark:bg-[#131E33] border border-[#E1E4EA] dark:border-[#23334F] px-1.5 py-0.2 rounded">
                                {at('categories.productCount', { count: sCount })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => openModal(sub)}
                                className="p-1 text-[#5B6577] dark:text-slate-400 hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteCandidate(sub)}
                                className="p-1 text-[#5B6577] dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-lg rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto admin-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                {editingCategory ? at('categories.edit') : at('categories.addNew')}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <BilingualField
              label={at('categories.nameLabel')}
              required
              helperText={at('categories.nameHint')}
              valueBn={nameBn}
              valueEn={nameEn}
              onChangeBn={setNameBn}
              onChangeEn={handleNameEnChange}
              placeholderBn="যেমন: ইলেকট্রনিক্স বা স্মার্ট ওয়াচ"
              placeholderEn="e.g. Electronics or Smart Watches"
            />

            <AdminFieldWrapper
              label="URL Slug"
              optional
              hint={at('categories.slugHint')}
            >
              <Input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. smart-watches"
                className="text-xs font-mono"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('categories.parentLabel')}
              optional
              hint={at('categories.parentHint')}
              tip={at('categories.parentTip')}
            >
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
              >
                <option value="">{at('categories.topLevel')}</option>
                {parentCategories
                  .filter((c) => c.id !== editingCategory?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {tAdminField(p, 'name')}
                    </option>
                  ))}
              </select>
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('categories.imageLabel')}
              optional
              hint={at('categories.imageHint')}
            >
              <ImageUploader
                bucket="categories"
                images={imageUrl ? [imageUrl] : []}
                onChange={(imgs) => setImageUrl(Array.isArray(imgs) ? imgs[0] || '' : imgs || '')}
                maxImages={1}
              />
            </AdminFieldWrapper>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminFieldWrapper
                label={at('categories.sortOrder')}
                optional
                hint={at('categories.sortHint')}
                tip={at('categories.sortTip')}
              >
                <Input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  placeholder="0"
                  className="text-xs font-mono"
                />
              </AdminFieldWrapper>

              <div className="flex items-center sm:pt-6">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-[#F47125]"
                  />
                  <span>{at('common.active')}</span>
                </label>
              </div>
            </div>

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
                {saving ? at('common.saving') : at('categories.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('categories.deleteTitle')}
          message={`${tAdminField(deleteCandidate, 'name')} — ${at('common.confirmProceed')}`}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteCategory()}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </div>
  );
};
