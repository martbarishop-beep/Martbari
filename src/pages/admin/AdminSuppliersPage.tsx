import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Truck,
  Phone,
  MessageCircle,
  Globe,
  Mail,
  MapPin,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { insertOrUpdateWithOptionalIsDemo } from '../../lib/demoIsolation';
import { isValidEmail } from '../../lib/validation';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { Supplier } from '../../types/database';

export const AdminSuppliersPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { at } = useAdminLanguage();
  const { showToast } = useToast();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Delete State
  const [deleteCandidate, setDeleteCandidate] = useState<Supplier | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.all([
        supabase.from('suppliers').select('*').order('name'),
        supabase.from('products').select('*'),
      ]);

      if (sRes.error) throw sRes.error;
      setSuppliers((sRes.data || []) as Supplier[]);

      const counts: Record<string, number> = {};
      if (pRes.data) {
        (pRes.data as Array<{ supplier_id: string | null; is_archived?: boolean }>).forEach((p) => {
          if (!p.is_archived && p.supplier_id) {
            counts[p.supplier_id] = (counts[p.supplier_id] || 0) + 1;
          }
        });
      }
      setProductCounts(counts);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load suppliers', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const openModal = (supplier?: Supplier) => {
    if (supplier) {
      setEditingSupplier(supplier);
      setName(supplier.name);
      setPhone(supplier.phone || '');
      setWhatsapp(supplier.whatsapp || '');
      setEmail(supplier.email || '');
      setWebsite(supplier.website || '');
      setAddress(supplier.address || '');
      setNotes(supplier.notes || '');
      setIsActive(supplier.is_active);
    } else {
      setEditingSupplier(null);
      setName('');
      setPhone('');
      setWhatsapp('');
      setEmail('');
      setWebsite('');
      setAddress('');
      setNotes('');
      setIsActive(true);
    }
    setIsModalOpen(true);
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!name.trim()) {
      showToast({ type: 'error', title: 'Supplier name is required' });
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      showToast({ type: 'error', title: 'Please enter a valid email address' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
        is_active: isActive,
      };

      const client = supabase;
      if (editingSupplier) {
        const { error } = await client
          .from('suppliers')
          .update(payload)
          .eq('id', editingSupplier.id);
        if (error) throw error;
      } else {
        const { error } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
          client
            .from('suppliers')
            .insert({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) }),
        );
        if (error) throw error;
      }

      showToast({
        type: 'success',
        title: editingSupplier ? 'Supplier Updated' : 'Supplier Added',
      });
      setIsModalOpen(false);
      void fetchData();
      await logActivity(
        editingSupplier ? 'UPDATE_SUPPLIER' : 'CREATE_SUPPLIER',
        'suppliers',
        editingSupplier?.id || null,
        { name }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSupplier = async () => {
    if (!supabase || !deleteCandidate) return;

    const count = productCounts[deleteCandidate.id] || 0;
    if (count > 0) {
      showToast({
        type: 'error',
        title: 'Cannot Delete Supplier',
        description: `This supplier has ${count} assigned product(s). Please reassign or update them first.`,
      });
      setDeleteCandidate(null);
      return;
    }

    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', deleteCandidate.id);
      if (error) throw error;

      showToast({ type: 'success', title: 'Supplier Deleted' });
      setSuppliers((prev) => prev.filter((s) => s.id !== deleteCandidate.id));
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setIsDeleting(false);
      setDeleteCandidate(null);
    }
  };

  const visibleSuppliers = suppliers.filter((s) => showArchived || !s.is_archived);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
            {at('suppliers.title')}
          </h1>
          <p className="mt-0.5 text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('suppliers.subtitle')}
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
            className="gap-1.5 bg-[#F47125] text-white hover:bg-[#e05e13]"
          >
            <Plus className="h-4 w-4" />
            {at('suppliers.add')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full flex h-48 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : visibleSuppliers.length === 0 ? (
          <div className="col-span-full">
            <AdminEmptyState
              icon={<Truck className="h-6 w-6" />}
              title={at('suppliers.noneFound')}
              description={at('suppliers.emptyDesc')}
              action={
                <Button
                  size="sm"
                  onClick={() => openModal()}
                  className="gap-1.5 bg-[#F47125] text-white hover:bg-[#D95F18]"
                >
                  <Plus className="h-4 w-4" />
                  {at('suppliers.add')}
                </Button>
              }
            />
          </div>
        ) : (
          visibleSuppliers.map((s) => {
            const count = productCounts[s.id] || 0;
            return (
              <div
                key={s.id}
                className={`flex flex-col justify-between rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4 ${
                  s.is_archived ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-[#0F1A2C] dark:text-slate-100 text-base">{s.name}</h3>
                        {s.is_archived && (
                          <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                            {at('common.archivedBadge')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-bold mt-1 inline-block">
                        {at('suppliers.linkedCount', { count })}
                      </span>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        s.is_active ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-slate-600'
                      }`}
                      title={s.is_active ? 'Active' : 'Inactive'}
                    />
                  </div>

                  {/* Contact details */}
                  <div className="mt-4 space-y-1.5 text-xs text-[#5B6577] dark:text-slate-400">
                    {s.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-gray-400 dark:text-slate-500" />
                        <span className="font-mono">{s.phone}</span>
                      </div>
                    )}
                    {s.whatsapp && (
                      <div className="flex items-center gap-2">
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="font-mono text-emerald-700 dark:text-emerald-300">{s.whatsapp}</span>
                      </div>
                    )}
                    {s.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-gray-400 dark:text-slate-500" />
                        <span>{s.email}</span>
                      </div>
                    )}
                    {s.address && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-gray-400 dark:text-slate-500 shrink-0" />
                        <span className="truncate">{s.address}</span>
                      </div>
                    )}
                  </div>

                  {s.notes && (
                    <p className="mt-3 rounded-lg bg-gray-50 dark:bg-[#0E1729] p-2 text-[11px] text-[#5B6577] dark:text-slate-400">
                      {s.notes}
                    </p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-between border-t border-[#F1F3F5] dark:border-[#1E2E4A] pt-3">
                  <div className="flex items-center gap-1.5">
                    {s.whatsapp && (
                      <a
                        href={`https://wa.me/88${s.whatsapp.replace(/^0/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-emerald-50 dark:bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/30"
                      >
                        WhatsApp
                      </a>
                    )}
                    {s.phone && (
                      <a
                        href={`tel:${s.phone}`}
                        className="rounded-lg bg-gray-100 dark:bg-[#182640] px-2.5 py-1 text-xs font-bold text-[#0F1A2C] dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-[#1E2E4A]"
                      >
                        {at('suppliers.call')}
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openModal(s)}
                      className="rounded p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteCandidate(s)}
                      className="rounded p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-red-50 dark:hover:bg-rose-500/15 hover:text-red-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Supplier Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleSaveSupplier}
            className="w-full max-w-md rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto admin-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                {editingSupplier ? at('suppliers.edit') : at('suppliers.add')}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <AdminFieldWrapper
              label={at('suppliers.nameOnlyLabel')}
              required
              hint={at('suppliers.nameHint')}
            >
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dhaka Tech Wholesale"
                required
                className="text-xs font-bold"
              />
            </AdminFieldWrapper>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminFieldWrapper
                label={at('suppliers.phone')}
                optional
                hint={at('suppliers.phoneHint')}
              >
                <Input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01712345678"
                  className="font-mono text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label="WhatsApp"
                optional
                hint={at('suppliers.whatsappHint')}
              >
                <Input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="01712345678"
                  className="font-mono text-xs"
                />
              </AdminFieldWrapper>
            </div>

            <AdminFieldWrapper
              label={at('suppliers.email')}
              optional
              hint={at('suppliers.emailHint')}
            >
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="orders@dhakatech.com"
                className="text-xs"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('suppliers.website')}
              optional
              hint={at('suppliers.websiteHint')}
            >
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://facebook.com/dhakatech"
                className="text-xs"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('suppliers.address')}
              optional
              hint={at('suppliers.addressHint')}
            >
              <Input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 12, Stadium Market, Dhaka"
                className="text-xs"
              />
            </AdminFieldWrapper>

            <AdminFieldWrapper
              label={at('suppliers.notes')}
              optional
              hint={at('suppliers.notesHint')}
            >
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="bKash 01712..., daily dispatch cutoff 4 PM"
                className="w-full rounded-[10px] border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] p-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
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
                {saving ? at('common.saving') : at('suppliers.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {deleteCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('suppliers.deleteTitle')}
          message={`${deleteCandidate.name} — ${at('common.confirmProceed')}`}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteSupplier()}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </div>
  );
};
