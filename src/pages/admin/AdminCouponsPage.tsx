import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Tag, Percent, DollarSign, Calendar, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/auth';
import { insertOrUpdateWithOptionalIsDemo } from '../../lib/demoIsolation';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { AdminDateTimePreview } from '../../components/admin/AdminDateInput';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { Coupon, CouponType } from '../../types/database';

export const AdminCouponsPage: React.FC = () => {
  const { user } = useAdminAuth();
  const { showToast } = useToast();
  const { at, formatAdminPrice, formatAdminDate } = useAdminLanguage();

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState<CouponType>('percent');
  const [value, setValue] = useState<number>(10);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(500);
  const [maxDiscount, setMaxDiscount] = useState<number | null>(null);
  const [usageLimit, setUsageLimit] = useState<number | null>(null);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Delete State
  const [deleteCandidate, setDeleteCandidate] = useState<Coupon | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCoupons = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCoupons((data || []) as Coupon[]);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load coupons', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCoupons();
  }, []);

  const toLocalDateTimeInputValue = (iso: string | null | undefined): string => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const openModal = (coupon?: Coupon) => {
    if (coupon) {
      setEditingCoupon(coupon);
      setCode(coupon.code);
      setType(coupon.type);
      setValue(coupon.value);
      setMinOrderAmount(coupon.min_order_amount);
      setMaxDiscount(coupon.max_discount);
      setUsageLimit(coupon.usage_limit);
      setStartsAt(toLocalDateTimeInputValue(coupon.starts_at));
      setEndsAt(toLocalDateTimeInputValue(coupon.ends_at));
      setIsActive(coupon.is_active);
    } else {
      setEditingCoupon(null);
      setCode('');
      setType('percent');
      setValue(10);
      setMinOrderAmount(500);
      setMaxDiscount(null);
      setUsageLimit(null);
      setStartsAt('');
      setEndsAt('');
      setIsActive(true);
    }
    setIsModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!code.trim()) {
      showToast({ type: 'error', title: 'Coupon code is required' });
      return;
    }
    if (!Number.isFinite(Number(value)) || Number(value) <= 0) {
      showToast({ type: 'error', title: 'Discount value must be greater than 0' });
      return;
    }
    if (type === 'percent' && Number(value) > 100) {
      showToast({ type: 'error', title: 'Percentage discount cannot exceed 100%' });
      return;
    }
    if (Number(minOrderAmount) < 0) {
      showToast({ type: 'error', title: 'Minimum order amount cannot be negative' });
      return;
    }
    if (maxDiscount !== null && Number(maxDiscount) < 0) {
      showToast({ type: 'error', title: 'Max discount cannot be negative' });
      return;
    }
    if (usageLimit !== null && Number(usageLimit) <= 0) {
      showToast({ type: 'error', title: 'Usage limit must be at least 1' });
      return;
    }
    if (startsAt && endsAt && new Date(endsAt).getTime() < new Date(startsAt).getTime()) {
      showToast({ type: 'error', title: 'End date must be after start date' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        type,
        value: Number(value),
        min_order_amount: Number(minOrderAmount) || 0,
        max_discount: maxDiscount ? Number(maxDiscount) : null,
        usage_limit: usageLimit ? Number(usageLimit) : null,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        is_active: isActive,
      };

      const client = supabase;
      if (editingCoupon) {
        const { error } = await client
          .from('coupons')
          .update(payload)
          .eq('id', editingCoupon.id);
        if (error) throw error;
      } else {
        const { error } = await insertOrUpdateWithOptionalIsDemo((includeIsDemo) =>
          client
            .from('coupons')
            .insert({ ...payload, ...(includeIsDemo ? { is_demo: false } : {}) }),
        );
        if (error) throw error;
      }

      showToast({
        type: 'success',
        title: editingCoupon ? 'Coupon Updated' : 'Coupon Created',
      });
      setIsModalOpen(false);
      void fetchCoupons();
      await logActivity(
        editingCoupon ? 'UPDATE_COUPON' : 'CREATE_COUPON',
        'coupons',
        editingCoupon?.id || null,
        { code: code.toUpperCase() }
      );
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCoupon = async () => {
    if (!supabase || !deleteCandidate) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase.from('coupons').delete().eq('id', deleteCandidate.id);
      if (error) throw error;
      showToast({ type: 'success', title: 'Coupon deleted' });
      setCoupons((prev) => prev.filter((c) => c.id !== deleteCandidate.id));
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Delete failed', description: (err as Error)?.message });
    } finally {
      setIsDeleting(false);
      setDeleteCandidate(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('coupons.title')}</h1>
          <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('coupons.subtitle')}
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => openModal()}
          className="gap-1.5 bg-[#F47125] text-white hover:bg-[#e05e13]"
        >
          <Plus className="h-4 w-4" />
          {at('coupons.add')}
        </Button>
      </div>

      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : coupons.length === 0 ? (
          <AdminEmptyState
            icon={<Tag className="h-6 w-6 text-[#F47125]" />}
            title={at('coupons.noneFound')}
            description={at('coupons.emptyDesc')}
            action={{
              label: at('coupons.add'),
              onClick: () => openModal(),
              icon: <Plus className="h-4 w-4" />,
            }}
          />
        ) : (
          <div className="overflow-x-auto admin-scrollbar">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] text-[#475569] dark:text-[#B8C5D8]">
                <tr>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.code')}</th>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.discount')}</th>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.minOrder')}</th>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.maxCap')}</th>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.used')}</th>
                  <th className="py-3 px-4 font-semibold">{at('coupons.col.validity')}</th>
                  <th className="py-3 px-4 font-semibold">{at('common.status')}</th>
                  <th className="py-3 px-4 text-right font-semibold">{at('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#0F1A2C] dark:text-slate-100">
                      <span className="rounded bg-orange-50 dark:bg-[#F47125]/15 px-2 py-1 text-[#F47125] dark:text-[#FF8A47] border border-orange-200 dark:border-[#F47125]/30">
                        {c.code}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100">
                      {c.type === 'percent' ? `${c.value}%` : formatAdminPrice(c.value)}
                    </td>
                    <td className="py-3 px-4 text-[#5B6577] dark:text-slate-400 tabular-nums">{formatAdminPrice(c.min_order_amount)}</td>
                    <td className="py-3 px-4 text-[#5B6577] dark:text-slate-400 tabular-nums">
                      {c.max_discount ? formatAdminPrice(c.max_discount) : at('coupons.noCap')}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                      {c.used_count} {c.usage_limit ? `/ ${c.usage_limit}` : ''}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-[#5B6577] dark:text-slate-400">
                      {c.ends_at
                        ? at('coupons.until', { date: formatAdminDate(c.ends_at) })
                        : at('coupons.noExpiry')}
                    </td>
                    <td className="py-3 px-4">
                      {c.is_active ? (
                        <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {at('common.active')}
                        </span>
                      ) : (
                        <span className="rounded-full bg-gray-100 dark:bg-[#182640] px-2 py-0.5 text-[10px] font-bold text-gray-600 dark:text-slate-400">
                          {at('common.disabled')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openModal(c)}
                          className="rounded p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-[#182640] hover:text-[#0F1A2C] dark:hover:text-slate-100 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteCandidate(c)}
                          className="rounded p-1.5 text-[#5B6577] dark:text-slate-400 hover:bg-red-50 dark:hover:bg-rose-500/15 hover:text-red-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleSaveCoupon}
            className="w-full max-w-md rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto admin-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                {editingCoupon ? at('coupons.edit') : at('coupons.create')}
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
              label={at('coupons.col.code')}
              required
              hint={at('coupons.codeHint')}
            >
              <Input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. EID10, WELCOME50"
                required
                className="font-mono text-xs font-bold uppercase"
              />
            </AdminFieldWrapper>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminFieldWrapper
                label={at('coupons.typeLabel')}
                required
                hint={at('coupons.typeHint')}
              >
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as CouponType)}
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 py-2 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
                >
                  <option value="percent">% ({at('coupons.col.discount')})</option>
                  <option value="fixed">৳ ({at('coupons.col.discount')})</option>
                </select>
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('coupons.valueLabel')}
                required
                hint={at('coupons.valueHint')}
              >
                <Input
                  type="number"
                  min="1"
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  placeholder={type === 'percent' ? '10' : '100'}
                  required
                  className="text-xs font-bold"
                />
              </AdminFieldWrapper>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminFieldWrapper
                label={`${at('coupons.col.minOrder')} (৳)`}
                hint={at('coupons.minOrderHint')}
              >
                <Input
                  type="number"
                  min="0"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                  placeholder="500"
                  className="text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={`${at('coupons.col.maxCap')} (৳)`}
                optional
                hint={at('coupons.maxCapHint')}
                tip={at('coupons.maxCapTip')}
              >
                <Input
                  type="number"
                  min="0"
                  value={maxDiscount ?? ''}
                  onChange={(e) =>
                    setMaxDiscount(e.target.value ? Number(e.target.value) : null)
                  }
                  placeholder="200"
                  className="text-xs"
                />
              </AdminFieldWrapper>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminFieldWrapper
                label={at('coupons.usageLimitLabel')}
                optional
                hint={at('coupons.usageLimitHint')}
              >
                <Input
                  type="number"
                  min="1"
                  value={usageLimit ?? ''}
                  onChange={(e) => setUsageLimit(e.target.value ? Number(e.target.value) : null)}
                  placeholder="100"
                  className="text-xs"
                />
              </AdminFieldWrapper>

              <AdminFieldWrapper
                label={at('coupons.expiryLabel')}
                optional
                hint={at('coupons.expiryHint')}
              >
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="text-xs"
                />
                <AdminDateTimePreview value={endsAt} />
              </AdminFieldWrapper>
            </div>

            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0F1A2C] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-[#F47125]"
                />
                <span>{at('common.active')}</span>
              </label>
              <p className="mt-1 pl-5 text-[11px] text-[#475569] dark:text-[#B8C5D8]">
                {at('coupons.activeHint')}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#CBD5E1] dark:border-[#2D4063]">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                {at('common.cancel')}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="bg-[#F47125] text-white hover:bg-[#e05e13]"
              >
                {saving ? at('common.saving') : at('coupons.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {deleteCandidate && (
        <ConfirmDialog
          isOpen={true}
          title={at('coupons.deleteTitle')}
          message={`${at('common.confirmProceed')} (${deleteCandidate.code})`}
          confirmLabel={isDeleting ? at('common.deleting') : at('common.delete')}
          variant="danger"
          onConfirm={() => void handleDeleteCoupon()}
          onCancel={() => setDeleteCandidate(null)}
        />
      )}
    </div>
  );
};
