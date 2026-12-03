import React, { useEffect, useState, useMemo } from 'react';
import { History, Search, Filter, Clock, Eye, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { ActivityLog } from '../../types/database';

export const AdminActivityPage: React.FC = () => {
  const { showToast } = useToast();
  const { at, formatAdminDate } = useAdminLanguage();

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');

  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  const fetchLogs = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setLogs((data || []) as ActivityLog[]);
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load activity logs', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchAction = l.action.toLowerCase().includes(q);
        const matchEntity = l.entity.toLowerCase().includes(q);
        if (!matchAction && !matchEntity) return false;
      }

      if (entityFilter !== 'all' && l.entity !== entityFilter) return false;

      return true;
    });
  }, [logs, searchQuery, entityFilter]);

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('activity.title')}</h1>
        <p className="text-sm text-[#475569] dark:text-[#B8C5D8]">
          {at('activity.subtitle')}
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#B8C5D8]" />
            <Input
              type="text"
              placeholder={at('activity.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-xs"
            />
          </div>

          <div>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#0E1729] px-3 text-xs text-[#0F1A2C] dark:text-slate-100 focus:border-[#F47125] focus:outline-none"
            >
              <option value="all">{at('activity.allEntities')}</option>
              <option value="products">{at('nav.products')}</option>
              <option value="orders">{at('nav.orders')}</option>
              <option value="categories">{at('nav.categories')}</option>
              <option value="brands">{at('nav.brands')}</option>
              <option value="suppliers">{at('nav.suppliers')}</option>
              <option value="coupons">{at('nav.coupons')}</option>
              <option value="store_settings">{at('nav.settings')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Activity Logs Table */}
      <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#2D4063] bg-white dark:bg-[#131E33] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" className="text-[#F47125]" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={<History className="h-6 w-6" />}
              title={at('common.noRecords')}
              description={at('activity.emptyDesc')}
              action={
                searchQuery || entityFilter !== 'all' ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setEntityFilter('all');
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
                  <th className="py-3 px-4 font-semibold">{at('activity.col.timestamp')}</th>
                  <th className="py-3 px-4 font-semibold">{at('activity.col.action')}</th>
                  <th className="py-3 px-4 font-semibold">{at('activity.col.entity')}</th>
                  <th className="py-3 px-4 font-semibold">{at('activity.col.target')}</th>
                  <th className="py-3 px-4 text-right font-semibold">{at('common.details')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640]/60 transition-colors">
                    <td className="py-3 px-4 text-[#475569] dark:text-[#B8C5D8] flex items-center gap-1.5 font-mono text-[11px] whitespace-nowrap">
                      <Clock className="h-3.5 w-3.5 text-[#475569] dark:text-[#B8C5D8] shrink-0" />
                      {formatAdminDate(log.created_at, true)}
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-[#0F1A2C] dark:text-slate-100 bg-gray-100 dark:bg-[#182640] px-2 py-0.5 rounded text-[11px]">
                        {log.action}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-semibold text-[#C2410C] dark:text-[#FF9458] uppercase text-[11px]">
                      {log.entity}
                    </td>

                    <td className="py-3 px-4 font-mono text-[#475569] dark:text-[#B8C5D8] max-w-[120px] truncate">
                      {log.entity_id || '—'}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {log.details ? (
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#17263E] dark:text-slate-200 hover:text-[#F47125] dark:hover:text-[#FF8A47] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> {at('activity.viewJson')}
                        </button>
                      ) : (
                        <span className="text-[#475569] dark:text-[#B8C5D8]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* JSON Payload Viewer Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-2xl border border-transparent dark:border-[#23334F] bg-white dark:bg-[#131E33] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1E4EA] dark:border-[#23334F] pb-3">
              <h3 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                {at('activity.col.action')}: {selectedLog.action}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <pre className="max-h-72 overflow-y-auto admin-scrollbar rounded-xl bg-gray-900 dark:bg-[#0B1220] border border-transparent dark:border-[#23334F] p-4 font-mono text-xs text-emerald-400">
              {JSON.stringify(selectedLog.details, null, 2)}
            </pre>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-gray-100 dark:bg-[#182640] px-4 py-2 text-xs font-bold text-[#0F1A2C] dark:text-slate-100 hover:bg-gray-200 dark:hover:bg-[#23334F] transition-colors"
              >
                {at('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
