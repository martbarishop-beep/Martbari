import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  ShoppingBag,
  DollarSign,
  Ban,
  CheckCircle,
  Save,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { AdminFieldWrapper } from '../../components/admin/AdminFieldHint';
import { Customer, Order } from '../../types/database';

export const AdminCustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const { at, formatAdminPrice, formatAdminDate } = useAdminLanguage();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showVoided, setShowVoided] = useState(false);
  const [loading, setLoading] = useState(true);

  // Notes
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Block Modal
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [isUpdatingBlock, setIsUpdatingBlock] = useState(false);

  const fetchCustomer = async () => {
    if (!supabase || !id) return;
    setLoading(true);
    try {
      const { data: custData, error: custErr } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single();

      if (custErr) throw custErr;
      const c = custData as Customer;
      setCustomer(c);
      setNotes(c.notes || '');

      // Fetch customer orders by phone
      const { data: ordData } = await supabase
        .from('orders')
        .select('*')
        .eq('phone', c.phone)
        .order('created_at', { ascending: false });

      setOrders((ordData || []) as Order[]);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load customer', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCustomer();
  }, [id]);

  const handleSaveNotes = async () => {
    if (!supabase || !customer) return;
    setSavingNotes(true);
    try {
      const { error } = await supabase
        .from('customers')
        .update({ notes: notes.trim() || null })
        .eq('id', customer.id);
      if (error) throw error;
      showToast({ type: 'success', title: 'Customer notes saved' });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Save failed', description: (err as Error)?.message });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!supabase || !customer) return;
    setIsUpdatingBlock(true);
    try {
      const newStatus = !customer.is_blocked;
      const payload = {
        is_blocked: newStatus,
        block_reason: newStatus ? blockReason.trim() || 'Blocked by staff' : null,
      };

      const { error } = await supabase.from('customers').update(payload).eq('id', customer.id);
      if (error) throw error;

      setCustomer((prev) => (prev ? { ...prev, ...payload } : null));
      setIsBlockModalOpen(false);
      showToast({
        type: newStatus ? 'warning' : 'success',
        title: newStatus ? 'Customer Blocked' : 'Customer Unblocked',
      });
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Update failed', description: (err as Error)?.message });
    } finally {
      setIsUpdatingBlock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="lg" className="text-[#F47125]" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-8 text-center">
        <p className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
          {at('common.noRecords')}
        </p>
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F47125] px-4 py-2 text-xs font-bold text-white hover:bg-[#e05e13]"
        >
          <ArrowLeft className="h-4 w-4" />
          {at('common.back')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/customers"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] text-[#475569] dark:text-[#B8C5D8] hover:bg-gray-100 dark:hover:bg-[#182640] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{customer.name}</h1>
              {customer.is_archived ? (
                <span className="rounded-full bg-slate-200 dark:bg-slate-700/60 px-2 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {at('common.archivedBadge')}
                </span>
              ) : customer.is_blocked ? (
                <span className="rounded-full bg-red-100 dark:bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-red-700 dark:text-rose-300">
                  {at('orderDetail.blockedBadge')}
                </span>
              ) : (
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {at('common.active')}
                </span>
              )}
            </div>
            <p className="text-xs text-[#475569] dark:text-[#B8C5D8]">{at('suppliers.phone')}: {customer.phone}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {customer.is_blocked ? (
            <Button
              size="sm"
              variant="outline"
              onClick={handleToggleBlock}
              className="text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40 hover:bg-emerald-50 dark:hover:bg-emerald-500/15"
            >
              {at('customerDetail.unblock')}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsBlockModalOpen(true)}
              className="text-red-600 dark:text-rose-400 border-red-200 dark:border-rose-500/40 hover:bg-red-50 dark:hover:bg-rose-500/15"
            >
              <Ban className="h-3.5 w-3.5 mr-1" /> {at('customerDetail.block')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Cols: Order History Table */}
        <div className="space-y-6 lg:col-span-2">
          {(() => {
            const visibleOrders = showVoided ? orders : orders.filter((o) => !o.is_void);
            return (
              <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] px-5 py-3">
                  <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
                    {at('customerDetail.orderHistory', { count: visibleOrders.length })}
                  </h2>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showVoided}
                      onChange={(e) => setShowVoided(e.target.checked)}
                      className="rounded text-[#F47125]"
                    />
                    {at('common.showVoided')}
                  </label>
                </div>

                {visibleOrders.length === 0 ? (
                  <div className="p-6">
                    <AdminEmptyState
                      icon={<ShoppingBag className="h-6 w-6" />}
                      title={at('customerDetail.noOrders')}
                      description={at('customerDetail.ordersEmptyDesc')}
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto admin-scrollbar">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] text-[#475569] dark:text-[#B8C5D8]">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">{at('dashboard.col.order')}</th>
                          <th className="py-2.5 px-4 font-semibold">{at('activity.col.timestamp')}</th>
                          <th className="py-2.5 px-4 font-semibold">{at('orders.col.total')}</th>
                          <th className="py-2.5 px-4 font-semibold">{at('orders.col.payment')}</th>
                          <th className="py-2.5 px-4 font-semibold">{at('common.status')}</th>
                          <th className="py-2.5 px-4 text-right font-semibold">{at('orders.col.action')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                        {visibleOrders.map((o) => (
                          <tr
                            key={o.id}
                            className={`transition-colors ${
                              o.is_void
                                ? 'bg-gray-50/70 dark:bg-[#0E1729]/60 opacity-65'
                                : 'hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60'
                            }`}
                          >
                            <td className="py-3 px-4 font-mono font-bold text-[#0F1A2C] dark:text-slate-100">
                              <span className={o.is_void ? 'line-through' : ''}>{o.order_number}</span>
                              {o.is_void && (
                                <span className="ml-1.5 rounded bg-rose-100 dark:bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                  {at('common.voidedBadge')}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-[#475569] dark:text-[#B8C5D8]">
                              {formatAdminDate(o.created_at)}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                              {formatAdminPrice(o.total)}
                            </td>
                            <td className="py-3 px-4">
                              <StatusBadge type="payment" status={o.payment_status} />
                            </td>
                            <td className="py-3 px-4">
                              <StatusBadge type="order" status={o.status} />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Link
                                to={`/admin/orders/${o.id}`}
                                className="inline-flex items-center gap-1 font-bold text-[#17263E] dark:text-slate-200 hover:text-[#F47125] dark:hover:text-[#FF8A47]"
                              >
                                {at('common.view')} <ChevronRight className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Right 1 Col: Profile details & notes */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100 border-b border-[#E2E8F0] dark:border-[#1E2E4A] pb-2">
              {at('customerDetail.details')}
            </h2>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-[#475569] dark:text-[#B8C5D8]">{at('orderCreate.fullName')}</span>
                <p className="font-bold text-[#0F1A2C] dark:text-slate-100">{customer.name}</p>
              </div>
              <div>
                <span className="text-[#475569] dark:text-[#B8C5D8]">{at('suppliers.phone')}:</span>
                <p className="font-mono font-bold text-[#0F1A2C] dark:text-slate-100">{customer.phone}</p>
              </div>
              <div>
                <span className="text-[#475569] dark:text-[#B8C5D8]">{at('customerDetail.defaultAddress')}</span>
                <p className="text-[#0F1A2C] dark:text-slate-200">{customer.default_address || '—'}</p>
              </div>
              <div>
                <span className="text-[#475569] dark:text-[#B8C5D8]">{at('orderDetail.districtLabel')}</span>
                <p className="font-bold text-[#C2410C] dark:text-[#FF9458]">{customer.district || '—'}</p>
              </div>
            </div>

            {/* Quick Contact */}
            <div className="flex gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E2E4A]">
              <a
                href={`tel:${customer.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] py-2 text-xs font-bold text-[#0F1A2C] dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-[#182640]"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> {at('suppliers.call')}
              </a>
              <a
                href={`https://wa.me/88${customer.phone.replace(/^0/, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> WhatsApp
              </a>
            </div>

            {customer.is_blocked && customer.block_reason && (
              <div className="rounded-xl bg-red-50 dark:bg-rose-950/30 border border-red-200 dark:border-rose-500/30 p-3 text-xs text-red-800 dark:text-rose-200">
                <strong>{at('customerDetail.blockReason')}</strong> {customer.block_reason}
              </div>
            )}
          </div>

          {/* Internal Admin Notes */}
          <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs space-y-3">
            <AdminFieldWrapper
              label={at('customerDetail.staffNotes')}
              optional
              hint={at('customerDetail.notesHint')}
              rightSlot={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingNotes}
                  onClick={handleSaveNotes}
                >
                  {savingNotes ? at('common.saving') : at('common.save')}
                </Button>
              }
            >
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={at('orderDetail.staffNotePlaceholder')}
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] p-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
              />
            </AdminFieldWrapper>
          </div>
        </div>
      </div>

      {/* Block Dialog */}
      {isBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-red-600 dark:text-rose-400 flex items-center gap-2">
              <Ban className="h-5 w-5" /> {at('customerDetail.block')}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8C5D8]">
              {customer.phone}
            </p>
            <input
              type="text"
              placeholder={at('orderDetail.blockReasonPlaceholder')}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] p-2.5 text-xs text-[#0F1A2C] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#F47125] focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsBlockModalOpen(false)}>
                {at('common.cancel')}
              </Button>
              <Button size="sm" className="bg-red-600 text-white hover:bg-red-700" onClick={handleToggleBlock}>
                {isUpdatingBlock ? at('common.updating') : at('orderDetail.confirmBlock')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
