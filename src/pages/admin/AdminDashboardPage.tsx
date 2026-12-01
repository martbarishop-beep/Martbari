import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  DollarSign,
  Users,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  ChevronRight,
  Package,
  Plus,
  Image,
  Tag,
  Database,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { useToast } from '../../context/ToastContext';
import { CashPositionRow, Order, Product } from '../../types/database';

interface DashboardMetrics {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalProfit: number;
  averageOrderValue: number;
  newCustomers: number;
  cancelledOrders: number;
  cancellationRate: number;
}

const DELIVERED_STATUSES = new Set(['delivered', 'courier_paid', 'supplier_paid']);

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  placed_with_supplier: '#8B5CF6',
  ordered_from_supplier: '#8B5CF6',
  shipped: '#6366F1',
  delivered: '#10B981',
  courier_paid: '#0D9488',
  supplier_paid: '#059669',
  rejected: '#E11D48',
  cancelled: '#EF4444',
  returned: '#6B7280',
};

export const AdminDashboardPage: React.FC = () => {
  const { canAccess } = useAdminAuth();
  const { showToast } = useToast();
  const { adminLang, at, tAdminField, formatAdminPrice } = useAdminLanguage();
  const { isDark } = useAdminTheme();
  const [timeRange, setTimeRange] = useState<'today' | '7d' | '30d' | 'all'>('30d');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalProfit: 0,
    averageOrderValue: 0,
    newCustomers: 0,
    cancelledOrders: 0,
    cancellationRate: 0,
  });

  const [cashPosition, setCashPosition] = useState<CashPositionRow | null>(null);
  const [salesTrend, setSalesTrend] = useState<Array<{ date: string; sales: number; orders: number }>>([]);
  const [statusDistribution, setStatusDistribution] = useState<Array<{ name: string; value: number; color: string }>>([]);
  const [topProducts, setTopProducts] = useState<Array<{ name: string; sales: number; qty: number }>>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  const fetchDashboardData = async (isRefresh = false) => {
    if (!supabase) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      // Date filter calculation
      const now = new Date();
      let startDate: Date | null = null;
      if (timeRange === 'today') {
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (timeRange === '7d') {
        startDate = new Date();
        startDate.setDate(now.getDate() - 7);
      } else if (timeRange === '30d') {
        startDate = new Date();
        startDate.setDate(now.getDate() - 30);
      }

      // 1. Fetch Orders (excluding test orders from metrics)
      let ordersQuery = supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (startDate) {
        ordersQuery = ordersQuery.gte('created_at', startDate.toISOString());
      }

      const { data: ordersData, error: ordersError } = await ordersQuery;
      if (ordersError) throw ordersError;
      const allFetchedOrders = (ordersData || []) as Order[];
      const orders = allFetchedOrders.filter((o) => !o.is_test);

      // 2. Fetch Order Items for accurate dropshipping profit calculation & top products
      const orderIds = orders.map((o) => o.id);
      const itemCostByOrder = new Map<string, number>();
      const productCounts: Record<string, { name: string; sales: number; qty: number }> = {};

      if (orderIds.length > 0) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('product_name, unit_price, cost_price, quantity, order_id')
          .in('order_id', orderIds.slice(0, 500));

        if (itemsData) {
          itemsData.forEach((item) => {
            const qty = item.quantity || 1;
            const revenue = (item.unit_price || 0) * qty;
            const cost = (item.cost_price || 0) * qty;

            itemCostByOrder.set(item.order_id, (itemCostByOrder.get(item.order_id) || 0) + cost);

            if (!productCounts[item.product_name]) {
              productCounts[item.product_name] = { name: item.product_name, sales: 0, qty: 0 };
            }
            productCounts[item.product_name].sales += revenue;
            productCounts[item.product_name].qty += qty;
          });
        }
      }

      // Fetch Expenses in period (if table exists and user has reports access)
      let totalExpensesInPeriod = 0;
      if (canAccess('reports')) {
        try {
          let expQ = supabase
            .from('expenses')
            .select('amount, expense_date, is_void, is_test')
            .eq('is_void', false)
            .eq('is_test', false);
          if (startDate) {
            expQ = expQ.gte('expense_date', startDate.toISOString().slice(0, 10));
          }
          const { data: expData, error: expErr } = await expQ;
          if (!expErr && expData) {
            totalExpensesInPeriod = expData.reduce((s, e) => s + Number(e.amount || 0), 0);
          }
        } catch {
          // Ignore if expenses table hasn't been migrated yet
        }

        // Fetch v_cash_position summary
        try {
          const { data: cpData, error: cpErr } = await supabase
            .from('v_cash_position')
            .select('*')
            .maybeSingle();
          if (!cpErr && cpData) {
            setCashPosition(cpData as CashPositionRow);
          }
        } catch {
          // Ignore if view hasn't been migrated yet
        }
      }

      let deliveredNetProfit = 0;
      let returnLoss = 0;
      orders.forEach((o) => {
        const courierCharge = Number(o.delivery_charge_courier ?? o.courier_fee ?? 0);
        const codFee = Number(o.cod_charge ?? 0);
        if (DELIVERED_STATUSES.has(o.status)) {
          const netCollected =
            Number(o.subtotal || 0) -
            Number(o.discount_amount || 0) +
            Number(o.delivery_charge_charged ?? o.delivery_charge ?? 0);
          const supplierCost = itemCostByOrder.get(o.id) || 0;
          deliveredNetProfit += netCollected - supplierCost - courierCharge - codFee;
        } else if (o.status === 'returned') {
          returnLoss += courierCharge + codFee + Number(o.return_adjustment || 0);
        }
      });

      const totalProfit = deliveredNetProfit - returnLoss - totalExpensesInPeriod;

      // 3. Calculate Key Metrics
      const activeOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected');
      const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const totalOrdersCount = orders.length;
      const pendingCount = orders.filter((o) => o.status === 'pending').length;
      const cancelledCount = orders.filter((o) => o.status === 'cancelled' || o.status === 'rejected' || o.status === 'returned').length;
      const aov = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
      const cancelRate = totalOrdersCount > 0 ? Math.round((cancelledCount / totalOrdersCount) * 100) : 0;

      // 4. Fetch New Customers count
      let customersQuery = supabase.from('customers').select('id', { count: 'exact', head: true });
      if (startDate) {
        customersQuery = customersQuery.gte('created_at', startDate.toISOString());
      }
      const { count: customersCount } = await customersQuery;

      setMetrics({
        totalRevenue,
        totalOrders: totalOrdersCount,
        pendingOrders: pendingCount,
        totalProfit,
        averageOrderValue: aov,
        newCustomers: customersCount || 0,
        cancelledOrders: cancelledCount,
        cancellationRate: cancelRate,
      });

      // 5. Build Sales Trend (by Day)
      const dayMap: Record<string, { sales: number; orders: number }> = {};
      activeOrders.forEach((o) => {
        const d = new Date(o.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!dayMap[d]) dayMap[d] = { sales: 0, orders: 0 };
        dayMap[d].sales += o.total || 0;
        dayMap[d].orders += 1;
      });
      const trend = Object.entries(dayMap).map(([date, val]) => ({
        date,
        sales: val.sales,
        orders: val.orders,
      }));
      setSalesTrend(trend.reverse());

      // 6. Build Status Distribution
      const statusCounts: Record<string, number> = {};
      orders.forEach((o) => {
        statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      });
      const distribution = Object.entries(statusCounts).map(([status, count]) => ({
        name: at(`status.${status}`) !== `status.${status}` ? at(`status.${status}`) : status.replace(/_/g, ' '),
        value: count,
        color: STATUS_COLORS[status] || '#94A3B8',
      }));
      setStatusDistribution(distribution);

      // 7. Top 5 Products
      const topList = Object.values(productCounts)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5);
      setTopProducts(topList);

      // 8. Recent 10 Orders (show real first, fallback include test if labeled)
      setRecentOrders(allFetchedOrders.slice(0, 10));

      // 9. Low stock alert products
      const { data: stockData } = await supabase
        .from('products')
        .select('*')
        .filter('stock', 'lte', 5)
        .order('stock', { ascending: true })
        .limit(6);
      if (stockData) {
        setLowStockProducts(stockData as Product[]);
      }
    } catch (err: unknown) {
      console.error('Dashboard load error:', err);
      showToast({
        type: 'error',
        title: 'Failed to load dashboard data',
        description: (err as Error)?.message || 'Please check Supabase connection',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void fetchDashboardData();
  }, [timeRange]);

  const handleQuickRestock = async (productId: string, currentStock: number) => {
    if (!supabase) return;
    const added = 10;
    const newStock = currentStock + added;
    try {
      const { error } = await supabase
        .from('products')
        .update({ stock: newStock, updated_at: new Date().toISOString() })
        .eq('id', productId);

      if (error) throw error;
      setLowStockProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: newStock } : p))
      );
      showToast({
        type: 'success',
        title: 'Stock Updated',
        description: `Added +${added} items to inventory.`,
      });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'Update failed',
        description: (err as Error)?.message,
      });
    }
  };

  const handleDashboardOrderAction = async (orderId: string, newStatus: 'confirmed' | 'rejected') => {
    if (!supabase) return;
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);
      if (error) throw error;

      await supabase.from('order_status_history').insert({
        order_id: orderId,
        status: newStatus,
        note: newStatus === 'confirmed' ? 'Order approved by admin' : 'Order rejected by admin',
      });

      setRecentOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)),
      );
      showToast({
        type: 'success',
        title: newStatus === 'confirmed' ? 'Order Approved' : 'Order Rejected',
      });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'Failed to update order',
        description: (err as Error)?.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" className="text-[#F47125]" />
          <p className="text-sm font-medium text-[#5B6577] dark:text-slate-400">{at('dashboard.loading')}</p>
        </div>
      </div>
    );
  }

  const chartGridColor = isDark ? '#1E2E4A' : '#F1F3F5';
  const chartTickColor = isDark ? '#94A3B8' : '#64748B';
  const chartTooltipStyle = {
    borderRadius: '12px',
    border: isDark ? '1px solid #23334F' : '1px solid #E1E4EA',
    backgroundColor: isDark ? '#0E1729' : '#FFFFFF',
    color: isDark ? '#F1F5F9' : '#0F1A2C',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Range Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">{at('dashboard.title')}</h1>
          <p className="text-sm text-[#5B6577] dark:text-slate-400">{at('dashboard.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E1E4EA] bg-white p-1 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
            {(
              [
                { id: 'today', label: at('dashboard.range.today') },
                { id: '7d', label: at('dashboard.range.7d') },
                { id: '30d', label: at('dashboard.range.30d') },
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchDashboardData(true)}
            disabled={refreshing}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#F47125]' : ''}`} />
            {at('common.refresh')}
          </Button>
        </div>
      </div>

      {/* Quick Actions Launchpad */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E1E4EA] bg-white px-4 py-3 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
        <span className="mr-1 text-xs font-semibold text-[#5B6577] dark:text-slate-400">
          {at('dashboard.quickActions')}:
        </span>
        <Link
          to="/admin/products/new"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#F47125] px-3.5 text-xs font-semibold text-white hover:bg-[#D95F18] transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{at('dashboard.quickAddProduct').replace(/^\+\s*/, '')}</span>
        </Link>
        <Link
          to="/admin/orders?status=pending"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E1E4EA] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-white dark:border-[#23334F] dark:bg-[#182640] dark:text-slate-200 dark:hover:border-slate-500/60 dark:hover:bg-[#1E2E4A] transition-colors"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-[#F47125]" />
          <span>{at('dashboard.quickPendingOrders')}</span>
          {metrics.pendingOrders > 0 && (
            <span className="rounded-full bg-[#F47125]/15 px-1.5 py-0.2 text-[10px] font-bold text-[#F47125] dark:text-[#FF8A47] tabular-nums">
              {metrics.pendingOrders}
            </span>
          )}
        </Link>
        <Link
          to="/admin/banners"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E1E4EA] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-white dark:border-[#23334F] dark:bg-[#182640] dark:text-slate-200 dark:hover:border-slate-500/60 dark:hover:bg-[#1E2E4A] transition-colors"
        >
          <Image className="h-3.5 w-3.5 text-[#17263E] dark:text-slate-300" />
          <span>{at('dashboard.quickBanners')}</span>
        </Link>
        <Link
          to="/admin/coupons"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E1E4EA] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-white dark:border-[#23334F] dark:bg-[#182640] dark:text-slate-200 dark:hover:border-slate-500/60 dark:hover:bg-[#1E2E4A] transition-colors"
        >
          <Tag className="h-3.5 w-3.5 text-[#17263E] dark:text-slate-300" />
          <span>{at('dashboard.quickCoupons')}</span>
        </Link>
        <Link
          to="/admin/demo-data"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E1E4EA] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-white dark:border-[#23334F] dark:bg-[#182640] dark:text-slate-200 dark:hover:border-slate-500/60 dark:hover:bg-[#1E2E4A] transition-colors"
        >
          <Database className="h-3.5 w-3.5 text-[#17263E] dark:text-slate-300" />
          <span>{at('dashboard.quickDemoControl')}</span>
        </Link>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Sales */}
        <Link
          to="/admin/reports"
          className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs transition-all hover:border-[#17263E]/25 hover:shadow-sm dark:border-[#23334F] dark:bg-[#131E33] dark:hover:border-slate-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
              {at('dashboard.kpi.revenue')}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
              {formatAdminPrice(metrics.totalRevenue)}
            </div>
            <p className="mt-1 flex items-center text-xs text-[#5B6577] dark:text-slate-400 tabular-nums">
              <span>
                {at('dashboard.kpi.avgOrder')} {formatAdminPrice(metrics.averageOrderValue)}
              </span>
            </p>
          </div>
        </Link>

        {/* Total Orders */}
        <Link
          to="/admin/orders"
          className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs transition-all hover:border-[#17263E]/25 hover:shadow-sm dark:border-[#23334F] dark:bg-[#131E33] dark:hover:border-slate-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
              {at('dashboard.kpi.orders')}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-sky-500/15 dark:text-sky-400">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
              {metrics.totalOrders.toLocaleString()}
            </div>
            <p className="mt-1 flex items-center text-xs text-amber-600 dark:text-amber-400 font-medium">
              <Clock className="mr-1 h-3.5 w-3.5" />
              {at('dashboard.kpi.pendingConfirm', { count: metrics.pendingOrders })}
            </p>
          </div>
        </Link>

        {/* Delivered Profit */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
              {at('dashboard.kpi.profit')}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#F47125] dark:bg-[#F47125]/15 dark:text-[#FF8A47]">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-[#F47125] dark:text-[#FF8A47] tabular-nums">
              {formatAdminPrice(metrics.totalProfit)}
            </div>
            <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.kpi.profitNote')}</p>
          </div>
        </div>

        {/* Customers & Cancellation */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
              {at('dashboard.kpi.customers')}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-violet-500/15 dark:text-violet-400">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                {metrics.newCustomers}
              </div>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  metrics.cancellationRate > 15
                    ? 'bg-red-50 text-red-600 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'bg-gray-100 text-[#5B6577] dark:bg-[#182640] dark:text-slate-300'
                }`}
              >
                {at('dashboard.kpi.cancelRate', { rate: metrics.cancellationRate })}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.kpi.newCustomersNote')}</p>
          </div>
        </div>
      </div>

      {/* Dropshipping Cash Position Quick Strip (Admin & Manager only) */}
      {canAccess('reports') && cashPosition && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/admin/payments"
            className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/40 px-4 py-3 hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/15 transition-colors"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {at('payments.courierReceivable')}
              </p>
              <p className="text-lg font-black text-indigo-900 dark:text-indigo-100 tabular-nums">
                {formatAdminPrice(Number(cashPosition.total_courier_receivable || 0))}
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
          </Link>

          <Link
            to="/admin/payments"
            className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/40 px-4 py-3 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:hover:bg-amber-500/15 transition-colors"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {at('payments.supplierPayable')}
              </p>
              <p className="text-lg font-black text-amber-900 dark:text-amber-100 tabular-nums">
                {formatAdminPrice(Number(cashPosition.total_supplier_payable || 0))}
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-amber-600 dark:text-amber-300" />
          </Link>

          <Link
            to="/admin/reports"
            className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 px-4 py-3 hover:bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/15 transition-colors"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {at('payments.netCashBalance')}
              </p>
              <p className="text-lg font-black text-emerald-900 dark:text-emerald-100 tabular-nums">
                {formatAdminPrice(
                  Number(cashPosition.total_courier_settled_in || 0) +
                    Number(cashPosition.total_prepaid_in || 0) -
                    Number(cashPosition.total_supplier_paid_out || 0) -
                    Number(cashPosition.total_expenses_out || 0),
                )}
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
          </Link>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue Trend Area Chart */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs lg:col-span-2 dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">{at('dashboard.chart.salesTitle')}</h2>
              <p className="text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.chart.salesSub')}</p>
            </div>
          </div>

          <div className="h-72 w-full">
            {salesTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#5B6577] dark:text-slate-400">
                {at('dashboard.chart.noSales')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F47125" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#F47125" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                  <XAxis dataKey="date" stroke={chartTickColor} fontSize={11} tickLine={false} />
                  <YAxis
                    stroke={chartTickColor}
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `৳${v}`}
                  />
                  <Tooltip
                    formatter={(value: any) => [`৳${Number(value || 0).toLocaleString()}`, at('dashboard.chart.salesUnit')]}
                    contentStyle={chartTooltipStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#F47125"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#salesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">{at('dashboard.chart.statusTitle')}</h2>
            <p className="text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.chart.statusSub')}</p>
          </div>

          <div className="h-52 w-full">
            {statusDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#5B6577] dark:text-slate-400">
                {at('dashboard.chart.noOrders')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {statusDistribution.slice(0, 6).map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="truncate text-[#5B6577] dark:text-slate-400">{item.name}</span>
                <span className="ml-auto font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lower Row: Recent Orders & Low Stock Alert */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent 10 Orders Table */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs lg:col-span-2 dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">{at('dashboard.recentOrders')}</h2>
              <p className="text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.recentOrdersSub')}</p>
            </div>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#F47125] hover:underline shrink-0"
            >
              {at('dashboard.viewAllOrders')} <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="admin-scrollbar overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E1E4EA] text-[#5B6577] dark:border-[#1E2E4A] dark:text-slate-400">
                <tr>
                  <th className="pb-2.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.order')}</th>
                  <th className="pb-2.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.customer')}</th>
                  <th className="pb-2.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.district')}</th>
                  <th className="pb-2.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.total')}</th>
                  <th className="pb-2.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.status')}</th>
                  <th className="pb-2.5 text-right font-semibold whitespace-nowrap">{at('dashboard.col.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] dark:divide-[#1E2E4A]">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[#5B6577] dark:text-slate-400">
                      {at('dashboard.chart.noOrders')}
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#182640] transition-colors">
                      <td className="py-3 pr-3 font-semibold text-[#0F1A2C] dark:text-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono">{order.order_number}</span>
                          {order.is_test && (
                            <span className="inline-flex items-center rounded-full bg-gray-200 px-1.5 py-0.5 text-[9px] font-bold text-gray-700 dark:bg-slate-700 dark:text-slate-200">
                              {at('orders.testBadge')}
                            </span>
                          )}
                          {order.source === 'ai_chat' && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-100 border border-purple-200 px-1.5 py-0.5 text-[9px] font-bold text-purple-700 dark:bg-violet-500/20 dark:border-violet-500/30 dark:text-violet-300">
                              <Sparkles className="h-2.5 w-2.5 text-purple-600 dark:text-violet-300" />
                              AI Chat
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <div className="font-medium text-[#0F1A2C] dark:text-slate-100">{order.customer_name}</div>
                        <div className="text-[11px] text-[#5B6577] dark:text-slate-400">{order.phone}</div>
                      </td>
                      <td className="py-3 pr-3 text-[#5B6577] dark:text-slate-400 whitespace-nowrap">{order.district}</td>
                      <td className="py-3 pr-3 font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatAdminPrice(order.total)}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <StatusBadge type="order" status={order.status} />
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {order.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDashboardOrderAction(order.id, 'confirmed')}
                              title={adminLang === 'bn' ? 'অ্যাপ্রুভ করুন' : 'Approve'}
                              className="inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <Check className="h-3 w-3" /> {adminLang === 'bn' ? 'অ্যাপ্রুভ' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDashboardOrderAction(order.id, 'rejected')}
                              title={adminLang === 'bn' ? 'রিজেক্ট করুন' : 'Reject'}
                              className="inline-flex items-center gap-0.5 rounded-md bg-rose-50 border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/25 cursor-pointer"
                            >
                              <X className="h-3 w-3" /> {adminLang === 'bn' ? 'রিজেক্ট' : 'Reject'}
                            </button>
                          </div>
                        ) : (
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#17263E] hover:text-[#F47125] dark:text-slate-300 dark:hover:text-[#FF8A47]"
                          >
                            {at('common.details')} <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Watchlist */}
        <div className="rounded-2xl border border-[#E1E4EA] bg-white p-5 shadow-xs dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">{at('dashboard.lowStock')}</h2>
                <p className="text-xs text-[#5B6577] dark:text-slate-400">{at('dashboard.lowStockSub')}</p>
              </div>
            </div>
            <Link
              to="/admin/inventory"
              className="text-xs font-bold text-[#F47125] hover:underline shrink-0"
            >
              {at('nav.inventory')}
            </Link>
          </div>

          <div className="space-y-3">
            {lowStockProducts.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center text-center text-xs text-[#5B6577] dark:text-slate-400">
                <Package className="h-8 w-8 text-emerald-500 mb-1" />
                <span>{at('dashboard.healthyStock')}</span>
              </div>
            ) : (
              lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#E1E4EA] p-3 text-xs hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#0E1729] transition-colors"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="truncate font-semibold text-[#0F1A2C] dark:text-slate-100">{tAdminField(p, 'name')}</p>
                    <p className="text-[11px] text-[#5B6577] dark:text-slate-400">SKU: {p.sku}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-black px-2 py-0.5 rounded-md tabular-nums ${
                        p.stock === 0
                          ? 'bg-red-50 text-red-600 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {at('dashboard.leftCount', { count: p.stock })}
                    </span>
                    <button
                      onClick={() => void handleQuickRestock(p.id, p.stock)}
                      className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-[11px] font-semibold text-[#17263E] hover:bg-[#17263E] hover:text-white dark:bg-[#182640] dark:text-slate-200 dark:hover:bg-[#F47125] transition-colors cursor-pointer"
                      title="Quick add +10 items"
                    >
                      +10
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
