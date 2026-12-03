import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Download,
  Ban,
  CheckCircle,
  Phone,
  ArrowUpRight,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../lib/exportCsv';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { Customer } from '../../types/database';

export const AdminCustomersPage: React.FC = () => {
  const { showToast } = useToast();
  const { at, formatAdminPrice } = useAdminLanguage();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [showArchived, setShowArchived] = useState(false);

  const fetchCustomers = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCustomers((data || []) as Customer[]);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load customers', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (!showArchived && c.is_archived) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = c.name.toLowerCase().includes(q);
        const matchPhone = c.phone.toLowerCase().includes(q);
        const matchDistrict = c.district ? c.district.toLowerCase().includes(q) : false;
        if (!matchName && !matchPhone && !matchDistrict) return false;
      }

      if (statusFilter === 'active' && c.is_blocked) return false;
      if (statusFilter === 'blocked' && !c.is_blocked) return false;

      return true;
    });
  }, [customers, showArchived, searchQuery, statusFilter]);

  // Metrics (excluding archived customers)
  const activeCustomerList = useMemo(
    () => customers.filter((c) => !c.is_archived),
    [customers],
  );
  const totalCustomers = activeCustomerList.length;
  const repeatCustomers = activeCustomerList.filter((c) => c.total_orders > 1).length;
  const blockedCount = activeCustomerList.filter((c) => c.is_blocked).length;

  const handleExportCsv = () => {
    const rows = filteredCustomers.map((c) => ({
      Name: c.name,
      Phone: c.phone,
      Email: c.email || '',
      District: c.district || '',
      Address: c.default_address || '',
      'Total Orders': c.total_orders,
      'Total Spent': c.total_spent,
      Blocked: c.is_blocked ? 'Yes' : 'No',
      'Block Reason': c.block_reason || '',
    }));
    exportToCsv(`martbari-customers-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    showToast({ type: 'success', title: `Exported ${rows.length} customers to CSV` });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('customers.title')}</h1>
          <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('customers.subtitle')}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          className="gap-1.5"
        >
          <Download className="h-4 w-4" />
          {at('common.exportCsv')}
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
            {at('customers.total')}
          </span>
          <div className="mt-2 text-2xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">{totalCustomers}</div>
        </div>

        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
            {at('customers.repeat')}
          </span>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{repeatCustomers}</div>
        </div>

        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-5 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
            {at('customers.blocked')}
          </span>
          <div className="mt-2 text-2xl font-black text-red-600 dark:text-rose-400 tabular-nums">{blockedCount}</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#B8C5D8]" />
            <Input
              type="text"
              placeholder={at('customers.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-10 w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
            >
              <option value="all">{at('customers.filterAll')}</option>
              <option value="active">{at('customers.filterActive')}</option>
              <option value="blocked">{at('customers.filterBlocked')}</option>
            </select>
            <label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#475569] dark:text-slate-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-[#CBD5E1] dark:border-[#2D4063] text-[#F47125]"
              />
              <span>{at('common.showArchived')}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={<Users className="h-6 w-6" />}
              title={at('customers.noneFound')}
              description={at('customers.emptyDesc')}
              action={
                searchQuery || statusFilter !== 'all' || showArchived ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setShowArchived(false);
                    }}
                  >
                    {at('products.clearFilters')}
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto admin-scrollbar">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#CBD5E1] dark:border-[#2D4063] bg-[#F8FAFC] dark:bg-[#0E1729] text-[#475569] dark:text-[#B8C5D8]">
                <tr>
                  <th className="py-3 px-4 font-semibold">{at('orders.col.customer')}</th>
                  <th className="py-3 px-4 font-semibold">{at('suppliers.phone')}</th>
                  <th className="py-3 px-4 font-semibold">{at('dashboard.col.district')}</th>
                  <th className="py-3 px-4 font-semibold">{at('customers.col.orders')}</th>
                  <th className="py-3 px-4 font-semibold">{at('customers.col.spent')}</th>
                  <th className="py-3 px-4 font-semibold">{at('common.status')}</th>
                  <th className="py-3 px-4 text-right font-semibold">{at('orders.col.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {filteredCustomers.map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60 transition-colors ${
                      c.is_archived ? 'opacity-65' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#0F1A2C] dark:text-slate-100">{c.name}</div>
                      {c.email && <div className="text-[11px] text-[#475569] dark:text-[#B8C5D8]">{c.email}</div>}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-[#0F1A2C] dark:text-slate-200">{c.phone}</td>
                    <td className="py-3 px-4 text-[#475569] dark:text-[#B8C5D8]">{c.district || '—'}</td>
                    <td className="py-3 px-4 font-bold text-[#0F1A2C] dark:text-slate-100">
                      {c.total_orders}
                      {c.total_orders > 1 && (
                        <span className="ml-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 px-1.5 py-0.2 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {at('customers.repeatTag')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#C2410C] dark:text-[#FF9458] tabular-nums">
                      {formatAdminPrice(c.total_spent)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        {c.is_archived && (
                          <span className="rounded-full bg-slate-200 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                            {at('common.archivedBadge')}
                          </span>
                        )}
                        {c.is_blocked ? (
                          <span className="rounded-full bg-red-50 dark:bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-rose-300">
                            {at('customers.blockedStatus')}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            {at('common.active')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/customers/${c.id}`}
                        className="inline-flex items-center gap-1 font-bold text-[#17263E] dark:text-slate-200 hover:text-[#F47125] dark:hover:text-[#FF8A47]"
                      >
                        {at('customers.profileLink')} <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
