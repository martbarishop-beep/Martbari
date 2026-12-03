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
  Package,
  Plus,
  Image,
  Tag,
  Database,
  Sparkles,
  Check,
  X,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight as ArrowUpRightIcon,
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
} from 'recharts';
import { formatAdminShortDayMonth } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { StatusBadge } from '../../components/admin/StatusBadge';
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
  const { user, canAccess } = useAdminAuth();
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
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  const fetchDashboardData = async (isRefresh = false) => {
    if (!supabase) return;
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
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
      const orders = allFetchedOrders.filter((o) => !o.is_test && !o.is_void);

      // 2. Fetch Order Items for accurate dropshipping profit calculation
      const orderIds = orders.map((o) => o.id);
      const itemCostByOrder = new Map<string, number>();

      if (orderIds.length > 0) {
        for (let i = 0; i < orderIds.length; i += 200) {
          const chunk = orderIds.slice(i, i + 200);
          const { data: itemsData } = await supabase
            .from('order_items')
            .select('unit_price, cost_price, quantity, order_id')
            .in('order_id', chunk);

          if (itemsData) {
            itemsData.forEach((item) => {
              const qty = item.quantity || 1;
              const cost = (item.cost_price || 0) * qty;
              itemCostByOrder.set(item.order_id, (itemCostByOrder.get(item.order_id) || 0) + cost);
            });
          }
        }
      }

      // Fetch Expenses & Cash Position (if user has reports access)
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
        const courierCharge =
          Number(o.delivery_charge_courier) > 0
            ? Number(o.delivery_charge_courier)
            : Number(o.courier_fee || 0);
        const codFee = Number(o.cod_charge ?? 0);
        if (DELIVERED_STATUSES.has(o.status)) {
          const deliveryCharged =
            Number(o.delivery_charge_charged) > 0
              ? Number(o.delivery_charge_charged)
              : Number(o.delivery_charge || 0);
          const netCollected =
            Number(o.subtotal || 0) - Number(o.discount_amount || 0) + deliveryCharged;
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
      const cancelledCount = orders.filter(
        (o) => o.status === 'cancelled' || o.status === 'rejected' || o.status === 'returned',
      ).length;
      const aov = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
      const cancelRate = totalOrdersCount > 0 ? Math.round((cancelledCount / totalOrdersCount) * 100) : 0;

      // 4. Fetch New Customers count (excluding archived customers)
      let customersQuery = supabase.from('customers').select('*');
      if (startDate) {
        customersQuery = customersQuery.gte('created_at', startDate.toISOString());
      }
      const { data: customerRows } = await customersQuery;
      const customersCount = ((customerRows || []) as Array<{ is_archived?: boolean }>).filter(
        (c) => !c.is_archived,
      ).length;

      setMetrics({
        totalRevenue,
        totalOrders: totalOrdersCount,
        pendingOrders: pendingCount,
        totalProfit,
        averageOrderValue: aov,
        newCustomers: customersCount,
        cancelledOrders: cancelledCount,
        cancellationRate: cancelRate,
      });

      // 5. Build Sales Trend (by Day, day-first e.g. "3 Dec" / "৩ ডিসে")
      const dayMap: Record<string, { sales: number; orders: number }> = {};
      activeOrders.forEach((o) => {
        const d = formatAdminShortDayMonth(o.created_at, adminLang);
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
      const distribution = Object.entries(statusCounts).map(([status, count]) => {
        const translated = at(`status.${status}`);
        return {
          name: translated || status.replace(/_/g, ' '),
          value: count,
          color: STATUS_COLORS[status] || '#94A3B8',
        };
      });
      setStatusDistribution(distribution);

      // 7. Recent Orders (exclude voided; store up to 10; display max 4 compactly)
      setRecentOrders(allFetchedOrders.filter((o) => !o.is_void).slice(0, 10));

      // 8. Low stock alert products (exclude inactive/archived/untracked and honor per-product threshold)
      const { data: stockData } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true);
      if (stockData) {
        const lowList = (stockData as Product[])
          .filter(
            (p) =>
              !p.is_archived &&
              p.track_stock !== false &&
              Number(p.stock || 0) <= Number(p.low_stock_threshold ?? 5),
          )
          .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0))
          .slice(0, 6);
        setLowStockProducts(lowList);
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
  }, [timeRange, adminLang]);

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
        prev.map((p) => (p.id === productId ? { ...p, stock: newStock } : p)),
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
    const targetOrder = recentOrders.find((o) => o.id === orderId);
    if (targetOrder?.is_void) return;
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);
      if (error) throw error;

      if (
        newStatus === 'rejected' &&
        !targetOrder?.is_test &&
        targetOrder?.status !== 'cancelled' &&
        targetOrder?.status !== 'rejected' &&
        targetOrder?.status !== 'returned'
      ) {
        const { data: oiData } = await supabase
          .from('order_items')
          .select('product_id, variant_id, quantity')
          .eq('order_id', orderId);
        const typedItems = (oiData || []) as Array<{
          product_id: string | null;
          variant_id: string | null;
          quantity: number;
        }>;
        const prodIds = Array.from(
          new Set(typedItems.map((it) => it.product_id).filter((pid): pid is string => Boolean(pid))),
        );
        if (prodIds.length > 0) {
          const { data: prodRows } = await supabase
            .from('products')
            .select('id, stock, track_stock')
            .in('id', prodIds);
          const prodMap = new Map<string, { stock: number; track_stock: boolean }>();
          for (const p of (prodRows || []) as Array<{ id: string; stock: number; track_stock: boolean }>) {
            prodMap.set(p.id, { stock: Number(p.stock || 0), track_stock: p.track_stock !== false });
          }

          const variantRestore = new Map<string, number>();
          const productRestore = new Map<string, number>();
          for (const it of typedItems) {
            if (!it.product_id) continue;
            const pInfo = prodMap.get(it.product_id);
            if (!pInfo || !pInfo.track_stock) continue;
            const qty = Number(it.quantity || 0);
            if (qty <= 0) continue;
            if (it.variant_id) {
              variantRestore.set(it.variant_id, (variantRestore.get(it.variant_id) || 0) + qty);
            } else {
              productRestore.set(it.product_id, (productRestore.get(it.product_id) || 0) + qty);
            }
          }

          for (const [variantId, qty] of variantRestore.entries()) {
            const { data: vr } = await supabase
              .from('product_variants')
              .select('stock')
              .eq('id', variantId)
              .maybeSingle();
            if (vr) {
              await supabase
                .from('product_variants')
                .update({ stock: Number(vr.stock || 0) + qty })
                .eq('id', variantId);
            }
          }

          for (const [productId, qty] of productRestore.entries()) {
            const pInfo = prodMap.get(productId);
            if (pInfo) {
              await supabase
                .from('products')
                .update({ stock: pInfo.stock + qty })
                .eq('id', productId);
            }
          }
        }
      }

      await supabase.from('order_status_history').insert({
        order_id: orderId,
        status: newStatus,
        note: newStatus === 'confirmed' ? 'Order approved by admin' : 'Order rejected by admin',
        changed_by: user?.id || null,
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
      <div className="flex h-80 items-center justify-center">
        <div className="flex flex-col items-center gap-2.5">
          <Spinner size="lg" className="text-[#F47125]" />
          <p className="text-xs font-medium text-[#5B6577] dark:text-slate-400">{at('dashboard.loading')}</p>
        </div>
      </div>
    );
  }

  const showCashCards = canAccess('reports') && Boolean(cashPosition);
  const netCashInHand = cashPosition
    ? Number(cashPosition.total_courier_settled_in || 0) +
      Number(cashPosition.total_prepaid_in || 0) -
      Number(cashPosition.total_supplier_paid_out || 0) -
      Number(cashPosition.total_expenses_out || 0)
    : 0;

  const visibleOrders = recentOrders.slice(0, 4);
  const visibleLowStock = lowStockProducts.slice(0, 3);

  const chartGridColor = isDark ? '#243554' : '#E2E8F0';
  const chartTickColor = isDark ? '#CBD5E1' : '#334155';
  const chartTooltipStyle = {
    borderRadius: '10px',
    border: isDark ? '1px solid #2D4063' : '1px solid #CBD5E1',
    backgroundColor: isDark ? '#0E1729' : '#FFFFFF',
    color: isDark ? '#F1F5F9' : '#0F1A2C',
    fontSize: '11px',
    padding: '6px 10px',
  };

  return (
    <div className="space-y-3">
      {/* Compact Header: Title + 1-line Subtitle Left, Range Tabs & Refresh Icon Right */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
            {at('dashboard.title')}
          </h1>
          <p className="text-xs text-[#475569] dark:text-[#B8C5D8]">
            {at('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-xl border border-slate-200/90 bg-white p-0.5 dark:border-[#23334F] dark:bg-[#131E33]">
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
                type="button"
                onClick={() => setTimeRange(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  timeRange === tab.id
                    ? 'bg-[#17263E] text-white dark:bg-[#F47125]'
                    : 'text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void fetchDashboardData(true)}
            disabled={refreshing}
            aria-label={at('common.refresh')}
            title={at('common.refresh')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-[#5B6577] hover:border-[#F47125]/40 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#F47125]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Compact Single-Row Quick Action Chips (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <span className="shrink-0 text-[11px] font-semibold text-[#5B6577] dark:text-slate-400 mr-0.5">
          {at('dashboard.quickActions')}:
        </span>
        <Link
          to="/admin/products/new"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#F47125] px-2.5 text-[11px] font-semibold text-white hover:bg-[#D95F18] transition-colors whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{at('dashboard.quickAddProduct').replace(/^\+\s*/, '')}</span>
        </Link>
        <Link
          to="/admin/orders?status=pending"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[11px] font-semibold text-[#0F1A2C] hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-slate-500/60 transition-colors whitespace-nowrap"
        >
          <ShoppingBag className="h-3 w-3 text-[#F47125]" />
          <span>{at('dashboard.quickPendingOrders')}</span>
          {metrics.pendingOrders > 0 && (
            <span className="rounded-md bg-[#F47125]/15 px-1 text-[10px] font-bold text-[#F47125] dark:text-[#FF8A47] tabular-nums">
              {metrics.pendingOrders}
            </span>
          )}
        </Link>
        <Link
          to="/admin/banners"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[11px] font-semibold text-[#0F1A2C] hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-slate-500/60 transition-colors whitespace-nowrap"
        >
          <Image className="h-3 w-3 text-[#5B6577] dark:text-slate-400" />
          <span>{at('dashboard.quickBanners')}</span>
        </Link>
        <Link
          to="/admin/coupons"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[11px] font-semibold text-[#0F1A2C] hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-slate-500/60 transition-colors whitespace-nowrap"
        >
          <Tag className="h-3 w-3 text-[#5B6577] dark:text-slate-400" />
          <span>{at('dashboard.quickCoupons')}</span>
        </Link>
        <Link
          to="/admin/demo-data"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 text-[11px] font-semibold text-[#0F1A2C] hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-slate-500/60 transition-colors whitespace-nowrap"
        >
          <Database className="h-3 w-3 text-[#5B6577] dark:text-slate-400" />
          <span>{at('dashboard.quickDemoControl')}</span>
        </Link>
      </div>

      {/* Unified Compact KPI & Cash Position Grid */}
      <div
        className={`grid grid-cols-2 gap-2.5 sm:grid-cols-4 ${
          showCashCards ? 'xl:grid-cols-7' : 'lg:grid-cols-4'
        }`}
      >
        {/* 1. Total Revenue */}
        <Link
          to="/admin/reports"
          className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-2.5 sm:p-3 hover:border-[#F47125]/50 dark:border-[#2D4063] dark:bg-[#131E33] dark:hover:border-slate-500 transition-colors min-w-0"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
              {at('dashboard.kpi.revenue')}
            </span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <DollarSign className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-1.5 text-lg sm:text-xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums truncate">
            {formatAdminPrice(metrics.totalRevenue)}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-[#B8C5D8] tabular-nums">
            {at('dashboard.kpi.avgOrder')} {formatAdminPrice(metrics.averageOrderValue)}
          </p>
        </Link>

        {/* 2. Total Orders (Urgent Amber Highlight when pending > 0) */}
        <Link
          to={metrics.pendingOrders > 0 ? '/admin/orders?status=pending' : '/admin/orders'}
          className={`flex flex-col justify-between rounded-xl border p-2.5 sm:p-3 transition-colors min-w-0 ${
            metrics.pendingOrders > 0
              ? 'border-[#F59E0B] bg-[#FFFBEB]/70 hover:border-[#D97706] dark:border-amber-500/50 dark:bg-amber-950/25'
              : 'border-[#CBD5E1] bg-white hover:border-[#F47125]/50 dark:border-[#2D4063] dark:bg-[#131E33]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
              {at('dashboard.kpi.orders')}
            </span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">
              <ShoppingBag className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-1.5 text-lg sm:text-xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
            {metrics.totalOrders.toLocaleString()}
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-bold text-[#B45309] dark:text-amber-300">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">{at('dashboard.kpi.pendingConfirm', { count: metrics.pendingOrders })}</span>
          </p>
        </Link>

        {/* 3. Realized Net Profit */}
        <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-2.5 sm:p-3 dark:border-[#2D4063] dark:bg-[#131E33] min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
              {at('dashboard.kpi.profit')}
            </span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#C2410C] dark:bg-[#F47125]/15 dark:text-[#FF9458]">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-1.5 text-lg sm:text-xl font-black text-[#C2410C] dark:text-[#FF9458] tabular-nums truncate">
            {formatAdminPrice(metrics.totalProfit)}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-[#B8C5D8]" title={at('dashboard.kpi.profitNote')}>
            {at('dashboard.kpi.profitNote')}
          </p>
        </div>

        {/* 4. Customers & Return Rate */}
        <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-2.5 sm:p-3 dark:border-[#2D4063] dark:bg-[#131E33] min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
              {at('dashboard.kpi.customers')}
            </span>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-700 dark:bg-violet-500/15 dark:text-violet-300">
              <Users className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
            <span className="text-lg sm:text-xl font-black text-[#0F1A2C] dark:text-slate-100 tabular-nums">
              {metrics.newCustomers}
            </span>
            <span
              className={`truncate text-[11px] font-bold tabular-nums ${
                metrics.cancellationRate > 15
                  ? 'text-[#B91C1C] dark:text-rose-300'
                  : 'text-[#475569] dark:text-[#B8C5D8]'
              }`}
            >
              {at('dashboard.kpi.cancelRate', { rate: metrics.cancellationRate })}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-[#B8C5D8]">
            {at('dashboard.kpi.newCustomersNote')}
          </p>
        </div>

        {/* 5-7. Cash Position Cards (Unified into same grid when reports access & data exist) */}
        {showCashCards && cashPosition && (
          <>
            <Link
              to="/admin/payments"
              className="flex flex-col justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-2.5 sm:p-3 hover:bg-indigo-50/70 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/15 transition-colors min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  {at('payments.courierReceivable')}
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-100/80 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-1.5 text-base sm:text-lg font-extrabold text-indigo-950 dark:text-indigo-100 tabular-nums truncate">
                {formatAdminPrice(Number(cashPosition.total_courier_receivable || 0))}
              </div>
              <p className="mt-0.5 truncate text-[10px] text-indigo-600/80 dark:text-indigo-300/80">
                {at('payments.tabCourier')} →
              </p>
            </Link>

            <Link
              to="/admin/payments"
              className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-amber-50/35 p-2.5 sm:p-3 hover:bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-500/10 dark:hover:bg-amber-500/15 transition-colors min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  {at('payments.supplierPayable')}
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100/80 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  <ArrowUpRightIcon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-1.5 text-base sm:text-lg font-extrabold text-amber-950 dark:text-amber-100 tabular-nums truncate">
                {formatAdminPrice(Number(cashPosition.total_supplier_payable || 0))}
              </div>
              <p className="mt-0.5 truncate text-[10px] text-amber-700/80 dark:text-amber-300/80">
                {at('payments.tabSupplier')} →
              </p>
            </Link>

            <Link
              to="/admin/reports"
              className="col-span-2 sm:col-span-2 xl:col-span-1 flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-2.5 sm:p-3 hover:bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/15 transition-colors min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  {at('payments.netCashBalance')}
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-1.5 text-base sm:text-lg font-extrabold text-emerald-950 dark:text-emerald-100 tabular-nums truncate">
                {formatAdminPrice(netCashInHand)}
              </div>
              <p className="mt-0.5 truncate text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                {at('nav.reports')} →
              </p>
            </Link>
          </>
        )}
      </div>

      {/* Charts Section (Side-by-Side on Desktop, Compact ~205px height) */}
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-3">
        {/* Revenue Trend Area Chart */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3 sm:p-3.5 lg:col-span-2 dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('dashboard.chart.salesTitle')}
            </h2>
            <span className="text-[11px] text-[#5B6577] dark:text-slate-400">
              {at('dashboard.chart.salesSub')}
            </span>
          </div>

          <div className="h-[175px] sm:h-[205px] w-full">
            {salesTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#5B6577] dark:text-slate-400">
                {at('dashboard.chart.noSales')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F47125" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#F47125" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                  <XAxis dataKey="date" stroke={chartTickColor} fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke={chartTickColor}
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `৳${v}`}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [
                      `৳${Number(value || 0).toLocaleString()}`,
                      at('dashboard.chart.salesUnit'),
                    ]}
                    contentStyle={chartTooltipStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#F47125"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#salesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Order Status Donut Chart + Side Legend */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3 sm:p-3.5 dark:border-[#23334F] dark:bg-[#131E33] flex flex-col">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('dashboard.chart.statusTitle')}
            </h2>
            <span className="text-[11px] text-[#5B6577] dark:text-slate-400">
              {at('dashboard.chart.statusSub')}
            </span>
          </div>

          {statusDistribution.length === 0 ? (
            <div className="flex flex-1 min-h-[175px] items-center justify-center text-xs text-[#5B6577] dark:text-slate-400">
              {at('dashboard.chart.noOrders')}
            </div>
          ) : (
            <div className="flex flex-1 flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-2 sm:gap-3">
              <div className="h-[155px] w-[155px] sm:h-[185px] sm:w-[155px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      innerRadius={42}
                      outerRadius={66}
                      paddingAngle={2.5}
                      dataKey="value"
                    >
                      {statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="w-full flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-1 gap-1.5 text-[11px]">
                {statusDistribution.slice(0, 6).map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-[#5B6577] dark:text-slate-400">{item.name}</span>
                    <span className="ml-auto font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lower Row: Recent Orders (Max 4 rows) & Low Stock Alert (Max 3 items) */}
      <div className="grid grid-cols-1 gap-2.5 sm:gap-3 lg:grid-cols-3">
        {/* Recent Orders Table */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-3 sm:p-3.5 lg:col-span-2 dark:border-[#23334F] dark:bg-[#131E33]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('dashboard.recentOrders')}
            </h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F47125] hover:underline shrink-0 whitespace-nowrap"
            >
              <span>{at('common.viewMore')}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="admin-scrollbar overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 text-[11px] text-[#5B6577] dark:border-[#1E2E4A] dark:text-slate-400">
                <tr>
                  <th className="pb-1.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.order')}</th>
                  <th className="pb-1.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.customer')}</th>
                  <th className="pb-1.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.district')}</th>
                  <th className="pb-1.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.total')}</th>
                  <th className="pb-1.5 font-semibold whitespace-nowrap pr-3">{at('dashboard.col.status')}</th>
                  <th className="pb-1.5 text-right font-semibold whitespace-nowrap">{at('dashboard.col.action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E2E4A]">
                {visibleOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 text-center text-xs text-[#5B6577] dark:text-slate-400">
                      {at('dashboard.chart.noOrders')}
                    </td>
                  </tr>
                ) : (
                  visibleOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="h-[42px] hover:bg-slate-50/90 dark:hover:bg-[#182640] transition-colors"
                    >
                      <td className="py-1.5 pr-3 font-semibold text-[#0F1A2C] dark:text-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[11px]">{order.order_number}</span>
                          {order.is_test && (
                            <span className="rounded bg-slate-200 px-1 py-0.2 text-[9px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                              {at('orders.testBadge')}
                            </span>
                          )}
                          {order.source === 'ai_chat' && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-purple-100 px-1 py-0.2 text-[9px] font-bold text-purple-700 dark:bg-violet-500/20 dark:text-violet-300">
                              <Sparkles className="h-2.5 w-2.5" />
                              AI
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-1.5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-[#0F1A2C] dark:text-slate-100 max-w-[130px] truncate">
                            {order.customer_name}
                          </span>
                          <span className="text-[10px] text-[#5B6577] dark:text-slate-400 tabular-nums hidden xl:inline">
                            {order.phone}
                          </span>
                        </div>
                      </td>
                      <td className="py-1.5 pr-3 text-[11px] text-[#5B6577] dark:text-slate-400 whitespace-nowrap">
                        {order.district}
                      </td>
                      <td className="py-1.5 pr-3 font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatAdminPrice(order.total)}
                      </td>
                      <td className="py-1.5 pr-3 whitespace-nowrap">
                        <StatusBadge type="order" status={order.status} />
                      </td>
                      <td className="py-1.5 text-right whitespace-nowrap">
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
                            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#17263E] hover:text-[#F47125] dark:text-slate-300 dark:hover:text-[#FF8A47]"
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

        {/* Low Stock Alert (Max 3 items, amber/red urgency tint when low items exist) */}
        <div
          className={`rounded-xl border p-3 sm:p-3.5 flex flex-col ${
            visibleLowStock.length > 0
              ? 'border-[#F59E0B] bg-[#FFFBEB]/60 dark:border-amber-500/45 dark:bg-amber-950/20'
              : 'border-[#CBD5E1] bg-white dark:border-[#2D4063] dark:bg-[#131E33]'
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 text-[#D97706] dark:text-amber-400 shrink-0" />
              <h2 className="truncate text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
                {at('dashboard.lowStock')}
              </h2>
            </div>
            <Link
              to="/admin/inventory"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F47125] hover:underline shrink-0 whitespace-nowrap"
            >
              <span>{at('common.viewMore')}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="flex-1 space-y-2">
            {visibleLowStock.length === 0 ? (
              <div className="flex h-32 flex-col items-center justify-center text-center text-xs text-[#5B6577] dark:text-slate-400">
                <Package className="h-6 w-6 text-emerald-500 mb-1" />
                <span>{at('dashboard.healthyStock')}</span>
              </div>
            ) : (
              visibleLowStock.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-2.5 py-2 text-xs hover:border-[#F47125]/40 dark:border-[#23334F] dark:bg-[#0E1729] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
                      {tAdminField(p, 'name')}
                    </p>
                    <p className="font-mono text-[10px] text-[#5B6577] dark:text-slate-400 truncate">
                      SKU: {p.sku}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                        p.stock === 0
                          ? 'bg-red-50 text-red-600 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {at('dashboard.leftCount', { count: p.stock })}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleQuickRestock(p.id, p.stock)}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-[#17263E] hover:bg-[#17263E] hover:text-white dark:bg-[#182640] dark:text-slate-200 dark:hover:bg-[#F47125] transition-colors cursor-pointer tabular-nums"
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
