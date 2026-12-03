import React, { useEffect, useState } from 'react';
import {
  Ban,
  BarChart3,
  Download,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { exportToCsv } from '../../lib/exportCsv';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { AdminEmptyState } from '../../components/admin/AdminEmptyState';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import {
  Expense,
  MonthlyProfitLossRow,
  Order,
  OrderItem,
  SupplierPayableSummaryRow,
} from '../../types/database';

const FULFILLED_STATUSES = new Set(['delivered', 'courier_paid', 'supplier_paid']);

export const AdminReportsPage: React.FC = () => {
  const { canAccess } = useAdminAuth();
  const { showToast } = useToast();
  const { adminLang, at, formatAdminPrice } = useAdminLanguage();
  const { isDark } = useAdminTheme();

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'month' | 'all'>('30d');
  const [loading, setLoading] = useState(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthlyPnl, setMonthlyPnl] = useState<MonthlyProfitLossRow[]>([]);
  const [supplierPayables, setSupplierPayables] = useState<SupplierPayableSummaryRow[]>([]);

  const fetchData = async () => {
    if (!supabase || !canAccess('reports')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const now = new Date();
      let startDate: Date | null = null;
      if (timeRange === '7d') {
        startDate = new Date();
        startDate.setDate(now.getDate() - 7);
      } else if (timeRange === '30d') {
        startDate = new Date();
        startDate.setDate(now.getDate() - 30);
      } else if (timeRange === 'month') {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      let q = supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (startDate) {
        q = q.gte('created_at', startDate.toISOString());
      }
      const { data: oData, error: oErr } = await q;
      if (oErr) throw oErr;
      const realOrders = ((oData || []) as Order[]).filter((o) => !o.is_test && !o.is_void);
      setOrders(realOrders);

      const orderIds = realOrders.map((o) => o.id);
      if (orderIds.length > 0) {
        const allOrderItems: OrderItem[] = [];
        for (let i = 0; i < orderIds.length; i += 200) {
          const chunk = orderIds.slice(i, i + 200);
          const { data: itData, error: itErr } = await supabase
            .from('order_items')
            .select('*')
            .in('order_id', chunk);
          if (itErr) throw itErr;
          if (itData) allOrderItems.push(...(itData as OrderItem[]));
        }
        setOrderItems(allOrderItems);
      } else {
        setOrderItems([]);
      }

      // Fetch non-void, non-test expenses
      try {
        let expQ = supabase
          .from('expenses')
          .select('*')
          .eq('is_void', false)
          .eq('is_test', false)
          .order('expense_date', { ascending: false });
        if (startDate) {
          expQ = expQ.gte('expense_date', startDate.toISOString().slice(0, 10));
        }
        const { data: expData, error: expErr } = await expQ;
        if (!expErr && expData) {
          setExpenses(expData as Expense[]);
        } else {
          setExpenses([]);
        }
      } catch {
        setExpenses([]);
      }

      // Fetch SQL P&L Views (gracefully fallback if migration not yet executed)
      try {
        const [pnlRes, supRes] = await Promise.all([
          supabase.from('v_monthly_profit_loss').select('*').limit(12),
          supabase.from('v_supplier_payables_summary').select('*'),
        ]);
        if (!pnlRes.error && pnlRes.data) {
          setMonthlyPnl(pnlRes.data as MonthlyProfitLossRow[]);
        }
        if (!supRes.error && supRes.data) {
          setSupplierPayables(supRes.data as SupplierPayableSummaryRow[]);
        }
      } catch {
        // Fallback silently
      }
    } catch (err: unknown) {
      showToast({ type: 'error', title: 'Failed to load report', description: (err as Error)?.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, [timeRange]);

  if (!canAccess('reports')) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <Ban className="mx-auto h-10 w-10 text-rose-500 mb-3" />
        <h2 className="text-lg font-bold text-[#0F1A2C] dark:text-slate-100">
          {adminLang === 'bn' ? 'অ্যাক্সেস সীমিত' : 'Access Restricted'}
        </h2>
        <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">
          {adminLang === 'bn'
            ? 'আর্থিক রিপোর্ট ও লাভ-ক্ষতি শুধুমাত্র Admin এবং Manager দেখতে পারবেন।'
            : 'Financial reports and profit & loss statements are restricted to Admin and Manager accounts.'}
        </p>
      </div>
    );
  }

  // Calculations (excluding cancelled/rejected & test orders)
  const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected');
  const deliveredOrders = orders.filter((o) => FULFILLED_STATUSES.has(o.status));
  const returnedOrders = orders.filter((o) => o.status === 'returned');
  const deliveredIds = new Set(deliveredOrders.map((o) => o.id));

  const totalGrossRevenue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const deliveredRevenue = deliveredOrders.reduce(
    (sum, o) =>
      sum +
      (Number(o.subtotal || 0) -
        Number(o.discount_amount || 0) +
        (Number(o.delivery_charge_charged) > 0
          ? Number(o.delivery_charge_charged)
          : Number(o.delivery_charge || 0))),
    0,
  );

  let deliveredCost = 0;
  orderItems.forEach((it) => {
    if (deliveredIds.has(it.order_id)) {
      deliveredCost += Number(it.cost_price || 0) * Number(it.quantity || 1);
    }
  });

  const deliveredCourierAndCodFees = deliveredOrders.reduce(
    (sum, o) =>
      sum +
      (Number(o.delivery_charge_courier) > 0
        ? Number(o.delivery_charge_courier)
        : Number(o.courier_fee || 0)) +
      Number(o.cod_charge ?? 0),
    0,
  );

  const returnLosses = returnedOrders.reduce(
    (sum, o) =>
      sum +
      (Number(o.delivery_charge_courier) > 0
        ? Number(o.delivery_charge_courier)
        : Number(o.courier_fee || 0)) +
      Number(o.cod_charge ?? 0) +
      Number(o.return_adjustment ?? 0),
    0,
  );

  const totalOperatingExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const grossTradingProfit = deliveredRevenue - deliveredCost - deliveredCourierAndCodFees - returnLosses;
  const netOperatingProfit = grossTradingProfit - totalOperatingExpenses;

  // Top products (exclude cancelled, rejected, and returned orders)
  const validNonReturnedIds = new Set(
    validOrders.filter((o) => o.status !== 'returned').map((o) => o.id),
  );
  const productSalesMap: Record<string, { name: string; qty: number; sales: number }> = {};
  orderItems.forEach((it) => {
    if (!validNonReturnedIds.has(it.order_id)) return;
    const qty = Number(it.quantity || 1);
    const unitSell = Number(it.selling_price ?? it.unit_price ?? 0);
    if (!productSalesMap[it.product_name]) {
      productSalesMap[it.product_name] = { name: it.product_name, qty: 0, sales: 0 };
    }
    productSalesMap[it.product_name].qty += qty;
    productSalesMap[it.product_name].sales += unitSell * qty;
  });

  const topProducts = Object.values(productSalesMap)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 8);

  // District Breakdown
  const districtMap: Record<string, number> = {};
  validOrders.forEach((o) => {
    const d = o.district || 'Other';
    districtMap[d] = (districtMap[d] || 0) + 1;
  });
  const districtList = Object.entries(districtMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  // Export CSV
  const handleExportReport = () => {
    if (monthlyPnl.length > 0) {
      const rows = monthlyPnl.map((m) => ({
        Month: m.month_start.slice(0, 7),
        'Delivered Orders': m.delivered_count,
        'Returned Orders': m.returned_count,
        'Gross Revenue': m.gross_revenue,
        'Supplier Cost': m.supplier_cogs,
        'Courier + COD Fees': Number(m.courier_charges || 0) + Number(m.cod_fees || 0),
        'Operating Expenses': m.operating_expenses,
        'Net Operating Profit': m.net_profit,
      }));
      exportToCsv(`martbari-pnl-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    } else {
      const rows = topProducts.map((p) => ({
        Product: p.name,
        'Units Sold': p.qty,
        'Total Sales': p.sales,
      }));
      exportToCsv(`martbari-financial-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    }
    showToast({ type: 'success', title: adminLang === 'bn' ? 'CSV এক্সপোর্ট সম্পন্ন' : 'Exported report to CSV' });
  };

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center">
        <Spinner size="lg" className="text-[#F47125]" />
      </div>
    );
  }

  const chartGridColor = isDark ? '#243554' : '#E2E8F0';
  const chartTickColor = isDark ? '#CBD5E1' : '#334155';
  const chartTooltipStyle = {
    borderRadius: '10px',
    border: isDark ? '1px solid #2D4063' : '1px solid #CBD5E1',
    backgroundColor: isDark ? '#0E1729' : '#FFFFFF',
    color: isDark ? '#F1F5F9' : '#0F1A2C',
    fontSize: '11px',
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
            {at('reports.title')}
          </h1>
          <p className="mt-0.5 text-sm text-[#475569] dark:text-[#B8C5D8]">
            {at('reports.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E1E4EA] bg-white p-1 dark:border-[#23334F] dark:bg-[#131E33]">
            {(
              [
                { id: '7d', label: at('dashboard.range.7d') },
                { id: '30d', label: at('dashboard.range.30d') },
                { id: 'month', label: at('reports.range.thisMonth') },
                { id: 'all', label: at('dashboard.range.all') },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTimeRange(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  timeRange === tab.id
                    ? 'bg-[#17263E] text-white shadow-xs dark:bg-[#F47125]'
                    : 'text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={() => void fetchData()} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> {at('common.refresh')}
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportReport} className="gap-1.5">
            <Download className="h-4 w-4" /> {at('common.exportCsv')}
          </Button>
        </div>
      </div>

      {/* Accounting KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
            {at('reports.grossOrders')}
          </span>
          <div className="mt-2 text-2xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
            {formatAdminPrice(totalGrossRevenue)}
          </div>
          <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">{at('reports.acrossOrders', { count: validOrders.length })}</p>
        </div>

        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
            {at('reports.deliveredRevenue')}
          </span>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-sky-400 tabular-nums">
            {formatAdminPrice(deliveredRevenue)}
          </div>
          <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">
            {adminLang === 'bn'
              ? `${deliveredOrders.length}টি ডেলিভার্ড/সেটেল্ড অর্ডার`
              : `${deliveredOrders.length} delivered/settled orders`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
            {at('reports.cogs')}
          </span>
          <div className="mt-2 text-2xl font-black text-gray-800 dark:text-slate-100 tabular-nums">
            {formatAdminPrice(deliveredCost)}
          </div>
          <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">
            {adminLang === 'bn'
              ? `কুরিয়ার/COD: ${formatAdminPrice(deliveredCourierAndCodFees)} · রিটার্ন ক্ষতি: ${formatAdminPrice(returnLosses)}`
              : `Courier/COD: ${formatAdminPrice(deliveredCourierAndCodFees)} · Returns: ${formatAdminPrice(returnLosses)}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
            {adminLang === 'bn' ? 'নিট অপারেটিং লাভ' : 'Net Operating Profit'}
          </span>
          <div
            className={`mt-2 text-2xl font-black tabular-nums ${
              netOperatingProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatAdminPrice(netOperatingProfit)}
          </div>
          <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">
            {adminLang === 'bn'
              ? `খরচ বাদ দিয়ে (${formatAdminPrice(totalOperatingExpenses)} খরচ)`
              : `After ${formatAdminPrice(totalOperatingExpenses)} operating expenses`}
          </p>
        </div>
      </div>

      {/* Monthly P&L Breakdown */}
      {monthlyPnl.length > 0 && (
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs space-y-3 dark:border-[#23334F] dark:bg-[#131E33]">
          <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100 uppercase tracking-wider">
            {adminLang === 'bn' ? 'মাসিক লাভ-ক্ষতি (P&L) বিবরণী' : 'Monthly Profit & Loss (P&L)'}
          </h2>
          <div className="admin-scrollbar overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E1E4EA] text-[#5B6577] dark:border-[#1E2E4A] dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'মাস' : 'Month'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'ডেলিভার্ড' : 'Delivered'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'রিটার্ন' : 'Returned'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'আয়' : 'Revenue'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'সাপ্লায়ার' : 'Supplier'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'কুরিয়ার+COD' : 'Courier+COD'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'অন্য খরচ' : 'Expenses'}</th>
                  <th className="py-2 text-right whitespace-nowrap">{adminLang === 'bn' ? 'নিট লাভ' : 'Net Profit'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {monthlyPnl.map((row) => {
                  const net = Number(row.net_profit || 0);
                  return (
                    <tr key={row.month_start} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640] transition-colors">
                      <td className="py-2.5 pr-3 font-mono font-bold text-[#0F1A2C] dark:text-slate-100 whitespace-nowrap">{row.month_start.slice(0, 7)}</td>
                      <td className="py-2.5 pr-3 tabular-nums dark:text-slate-200">{row.delivered_count}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-rose-600 dark:text-rose-400">{row.returned_count}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-semibold dark:text-slate-100">
                        {formatAdminPrice(Number(row.gross_revenue || 0))}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-[#5B6577] dark:text-slate-400">
                        {formatAdminPrice(Number(row.supplier_cogs || 0))}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-[#5B6577] dark:text-slate-400">
                        {formatAdminPrice(Number(row.courier_charges || 0) + Number(row.cod_fees || 0))}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-[#5B6577] dark:text-slate-400">
                        {formatAdminPrice(Number(row.operating_expenses || 0))}
                      </td>
                      <td
                        className={`py-2.5 text-right font-black tabular-nums whitespace-nowrap ${
                          net >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatAdminPrice(net)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supplier Payables Summary */}
      {supplierPayables.length > 0 && (
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs space-y-3 dark:border-[#23334F] dark:bg-[#131E33]">
          <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100 uppercase tracking-wider">
            {adminLang === 'bn' ? 'সাপ্লায়ার হিসাব ও বকেয়া সারসংক্ষেপ' : 'Supplier Payables Summary'}
          </h2>
          <div className="admin-scrollbar overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E1E4EA] text-[#5B6577] dark:border-[#1E2E4A] dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-3 whitespace-nowrap">{at('products.col.supplier')}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'বকেয়া অর্ডার' : 'Due Orders'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'মোট ক্রয়' : 'Total Billed'}</th>
                  <th className="py-2 pr-3 whitespace-nowrap">{adminLang === 'bn' ? 'পরিশোধিত' : 'Paid'}</th>
                  <th className="py-2 text-right whitespace-nowrap">{adminLang === 'bn' ? 'বকেয়া' : 'Due'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {supplierPayables.map((s) => (
                  <tr key={s.supplier_id || s.supplier_name || 'unknown'} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640] transition-colors">
                    <td className="py-2.5 pr-3 font-semibold text-[#0F1A2C] dark:text-slate-100">{s.supplier_name || '—'}</td>
                    <td className="py-2.5 pr-3 tabular-nums dark:text-slate-200">{s.due_orders_count}</td>
                    <td className="py-2.5 pr-3 tabular-nums dark:text-slate-200">{formatAdminPrice(Number(s.total_billed || 0))}</td>
                    <td className="py-2.5 pr-3 tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatAdminPrice(Number(s.total_paid || 0))}
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums text-amber-700 dark:text-amber-400">
                      {formatAdminPrice(Number(s.total_due || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Selling Products */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs space-y-4 dark:border-[#23334F] dark:bg-[#131E33]">
          <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100 uppercase tracking-wider">
            {at('reports.topProducts')}
          </h2>

          <div className="h-64 w-full">
            {topProducts.length === 0 ? (
              <AdminEmptyState
                icon={<BarChart3 className="h-5 w-5" />}
                title={at('reports.emptyTitle')}
                description={at('reports.emptyDesc')}
                className="h-full border-none py-4"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} horizontal={false} />
                  <XAxis type="number" stroke={chartTickColor} fontSize={10} tickFormatter={(v) => `৳${v}`} />
                  <YAxis type="category" dataKey="name" stroke={chartTickColor} width={110} fontSize={10} />
                  <Tooltip
                    formatter={(v: any) => [`৳${Number(v || 0).toLocaleString()}`, at('dashboard.kpi.revenue')]}
                    contentStyle={chartTooltipStyle}
                  />
                  <Bar dataKey="sales" fill="#F47125" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* District Order Volume */}
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-xs space-y-4 dark:border-[#2D4063] dark:bg-[#131E33]">
          <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100 uppercase tracking-wider">
            {at('reports.ordersByDistrict')}
          </h2>

          <div className="h-64 w-full">
            {districtList.length === 0 ? (
              <AdminEmptyState
                icon={<BarChart3 className="h-5 w-5" />}
                title={at('reports.emptyTitle')}
                description={at('reports.emptyDesc')}
                className="h-full border-none py-4"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districtList}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={chartTickColor} fontSize={10} />
                  <YAxis stroke={chartTickColor} fontSize={10} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="count" fill={isDark ? '#3B82F6' : '#17263E'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
