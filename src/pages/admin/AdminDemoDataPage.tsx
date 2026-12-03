import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Info,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useSettingsContext } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { logActivity } from '../../lib/auth';
import { invalidateBrandCache, invalidateCategoryCache } from '../../lib/categoryCache';
import { detectMissingDemoColumns, isMissingColumnError } from '../../lib/demoIsolation';
import { exportToCsv } from '../../lib/exportCsv';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { clearHomeCache } from '../HomePage';

const LOCAL_PURGED_FALLBACK_KEY = 'martbari_demo_data_purged';

interface CountsSummary {
  categories: number;
  demoCategories: number;
  brands: number;
  demoBrands: number;
  suppliers: number;
  demoSuppliers: number;
  products: number;
  demoProducts: number;
  images: number;
  demoImages: number;
  coupons: number;
  demoCoupons: number;
  reviews: number;
  demoReviews: number;
  banners: number;
  demoBanners: number;
}

interface TestCountsSummary {
  orders: number;
  supplierOrders: number;
  courierSettlements: number;
  supplierPayments: number;
  expenses: number;
}

type FactoryResetTargetKey =
  | 'products'
  | 'categories'
  | 'brands'
  | 'suppliers'
  | 'coupons'
  | 'reviews'
  | 'banners'
  | 'orders'
  | 'customers'
  | 'supplier_orders'
  | 'courier_settlements'
  | 'supplier_payments'
  | 'expenses';

type FactoryResetTargets = Record<FactoryResetTargetKey, boolean>;

interface AllEntityCounts {
  products: number;
  variants: number;
  images: number;
  categories: number;
  brands: number;
  suppliers: number;
  coupons: number;
  reviews: number;
  banners: number;
  orders: number;
  customers: number;
  supplier_orders: number;
  courier_settlements: number;
  supplier_payments: number;
  expenses: number;
}

interface FactoryResetBreakdown {
  deleted: Record<string, number>;
  voided: Record<string, number>;
  archived: Record<string, number>;
  archiveReasons: string[];
}

interface TargetPreviewCounts {
  deleteCount: number;
  voidCount: number;
  archiveCount: number;
}

interface RawResetSnapshot {
  products: Array<{
    id: string;
    category_id?: string | null;
    brand_id?: string | null;
    supplier_id?: string | null;
    is_archived?: boolean | null;
  }>;
  variantsCount: number;
  imagesCount: number;
  categories: Array<{ id: string; is_archived?: boolean | null }>;
  brands: Array<{ id: string; is_archived?: boolean | null }>;
  suppliers: Array<{ id: string; is_archived?: boolean | null }>;
  couponsCount: number;
  reviewsCount: number;
  bannersCount: number;
  orders: Array<{ id: string; customer_id?: string | null; is_void?: boolean | null }>;
  orderItems: Array<{ order_id: string; product_id?: string | null }>;
  customers: Array<{ id: string; is_archived?: boolean | null }>;
  supplierOrders: Array<{ id: string; order_id: string; supplier_id?: string | null; is_void?: boolean | null }>;
  settlements: Array<{ id: string; is_void?: boolean | null }>;
  settlementOrders: Array<{ order_id: string; is_void?: boolean | null }>;
  supplierPayments: Array<{ id: string; supplier_id?: string | null; is_void?: boolean | null }>;
  supplierPaymentOrders: Array<{ order_id: string; is_void?: boolean | null }>;
  expenses: Array<{ id: string; is_void?: boolean | null }>;
}

const EMPTY_SNAPSHOT: RawResetSnapshot = {
  products: [],
  variantsCount: 0,
  imagesCount: 0,
  categories: [],
  brands: [],
  suppliers: [],
  couponsCount: 0,
  reviewsCount: 0,
  bannersCount: 0,
  orders: [],
  orderItems: [],
  customers: [],
  supplierOrders: [],
  settlements: [],
  settlementOrders: [],
  supplierPayments: [],
  supplierPaymentOrders: [],
  expenses: [],
};

const DEFAULT_RESET_TARGETS: FactoryResetTargets = {
  products: true,
  categories: true,
  brands: true,
  suppliers: true,
  coupons: true,
  reviews: true,
  banners: true,
  orders: true,
  customers: true,
  supplier_orders: true,
  courier_settlements: true,
  supplier_payments: true,
  expenses: true,
};

interface PurgeDemoResponse {
  deleted?: {
    products?: number;
    product_images?: number;
    variants?: number;
    banners?: number;
    coupons?: number;
    reviews?: number;
    categories?: number;
    brands?: number;
    suppliers?: number;
  };
  skipped?: {
    products?: number;
    categories?: number;
    brands?: number;
    suppliers?: number;
  };
}

function isRpcMissingError(err: unknown, fnName = 'purge_demo_data'): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const msg = (e.message || '').toLowerCase();
  return (
    e.code === '42883' ||
    e.code === 'PGRST202' ||
    msg.includes('could not find the function') ||
    msg.includes(fnName)
  );
}

function mapFactoryResetErrorMessage(
  err: unknown,
  at: (key: string, vars?: Record<string, string | number>) => string,
): string {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (
    msg === 'SQL_MIGRATION_REQUIRED' ||
    lower.includes('column') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('prevent_financial_record_delete') ||
    lower.includes('financial ledger records cannot be deleted')
  ) {
    return at('demoData.factoryResetSqlUpdateRequired');
  }
  if (lower.includes('primary admin') || lower.includes('super_admin') || lower.includes('permission')) {
    return at('demoData.factoryResetPermissionError');
  }
  return at('demoData.factoryResetGenericError');
}

export const AdminDemoDataPage: React.FC = () => {
  const { role, user } = useAdminAuth();
  const { at, adminLang } = useAdminLanguage();
  const { settings, refreshSettings } = useSettingsContext();
  const { showToast } = useToast();

  const [counts, setCounts] = useState<CountsSummary | null>(null);
  const [testCounts, setTestCounts] = useState<TestCountsSummary>({
    orders: 0,
    supplierOrders: 0,
    courierSettlements: 0,
    supplierPayments: 0,
    expenses: 0,
  });
  const [snapshot, setSnapshot] = useState<RawResetSnapshot>(EMPTY_SNAPSHOT);
  const [busyMode, setBusyMode] = useState<
    'toggle' | 'remove' | 'purge_test' | 'factory_reset' | null
  >(null);
  const [optimisticShowDemo, setOptimisticShowDemo] = useState<boolean | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [lastResetBreakdown, setLastResetBreakdown] = useState<FactoryResetBreakdown | null>(null);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showPurgeTestModal, setShowPurgeTestModal] = useState(false);
  const [showFactoryResetModal, setShowFactoryResetModal] = useState(false);
  const [resetTargets, setResetTargets] = useState<FactoryResetTargets>(DEFAULT_RESET_TARGETS);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [backupBusy, setBackupBusy] = useState<'json' | 'csv' | null>(null);
  const [schemaPending, setSchemaPending] = useState(false);
  const [factoryResetMissing, setFactoryResetMissing] = useState(false);
  const [showFixGuide, setShowFixGuide] = useState(false);
  const [hasPurgeColumn, setHasPurgeColumn] = useState(true);
  const [localPurgedFlag, setLocalPurgedFlag] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(LOCAL_PURGED_FALLBACK_KEY) === '1';
    } catch {
      return false;
    }
  });

  const serverShowDemo = settings.show_demo_data !== false;
  const showDemoData = optimisticShowDemo !== null ? optimisticShowDemo : serverShowDemo;
  const isDemoPurged =
    settings.demo_data_purged === true || (!hasPurgeColumn && localPurgedFlag);
  const isSuperAdmin = role === 'admin';

  const safeCountTest = async (table: string): Promise<number> => {
    if (!supabase) return 0;
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('is_test', true);
      if (error || !data) return 0;
      return (data as Array<{ is_void?: boolean | null }>).filter((r) => !r.is_void).length;
    } catch {
      return 0;
    }
  };

  const safeSelectAll = async <T,>(table: string): Promise<T[]> => {
    if (!supabase) return [];
    try {
      const { data, error } = await supabase.from(table).select('*');
      if (error || !data) return [];
      return data as T[];
    } catch {
      return [];
    }
  };

  const safeCountAll = async (table: string): Promise<number> => {
    if (!supabase) return 0;
    try {
      const { count, error } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: true });
      if (error) return 0;
      return count ?? 0;
    } catch {
      return 0;
    }
  };

  const loadCounts = useCallback(async () => {
    if (!supabase) return;
    try {
      const [
        catRes,
        brandRes,
        supRes,
        prodRes,
        imgRes,
        couponRes,
        revRes,
        banRes,
        schemaCheck,
        resetReadyRes,
      ] = await Promise.all([
        supabase.from('categories').select('*'),
        supabase.from('brands').select('*'),
        supabase.from('suppliers').select('*'),
        supabase.from('products').select('*'),
        supabase.from('product_images').select('id, product_id'),
        supabase.from('coupons').select('*'),
        supabase.from('reviews').select('*'),
        supabase.from('banners').select('*'),
        detectMissingDemoColumns(supabase),
        supabase.rpc('check_factory_reset_ready'),
      ]);

      const isSchemaMissing = schemaCheck.missingShowDemoData || schemaCheck.missingIsDemo;
      setSchemaPending(isSchemaMissing);
      setHasPurgeColumn(!schemaCheck.missingDemoPurged);
      const isResetReady =
        !resetReadyRes.error &&
        Boolean((resetReadyRes.data as { ready?: boolean } | null)?.ready);
      setFactoryResetMissing(!isResetReady);

      const catsAll = (catRes.data ?? []) as Array<{
        id: string;
        is_demo?: boolean | null;
        is_archived?: boolean | null;
      }>;
      const brandsAll = (brandRes.data ?? []) as Array<{
        id: string;
        is_demo?: boolean | null;
        is_archived?: boolean | null;
      }>;
      const supsAll = (supRes.data ?? []) as Array<{
        id: string;
        is_demo?: boolean | null;
        is_archived?: boolean | null;
      }>;
      const prodsAll = (prodRes.data ?? []) as Array<{
        id: string;
        category_id?: string | null;
        brand_id?: string | null;
        supplier_id?: string | null;
        is_demo?: boolean | null;
        is_archived?: boolean | null;
      }>;

      const cats = catsAll.filter((c) => !c.is_archived);
      const brands = brandsAll.filter((b) => !b.is_archived);
      const sups = supsAll.filter((s) => !s.is_archived);
      const prods = prodsAll.filter((p) => !p.is_archived);
      const activeProdIds = new Set(prods.map((p) => p.id));

      const imgs = ((imgRes.data ?? []) as Array<{ id: string; product_id: string }>).filter(
        (img) => activeProdIds.has(img.product_id),
      );
      const coupons = (couponRes.data ?? []) as Array<{ is_demo?: boolean | null }>;
      const revs = (revRes.data ?? []) as Array<{ is_demo?: boolean | null }>;
      const bans = (banRes.data ?? []) as Array<{ is_demo?: boolean | null }>;

      const demoProdIds = new Set(
        prods.filter((p) => p.is_demo === true).map((p) => p.id),
      );

      setCounts({
        categories: cats.length,
        demoCategories: cats.filter((c) => c.is_demo === true).length,
        brands: brands.length,
        demoBrands: brands.filter((b) => b.is_demo === true).length,
        suppliers: sups.length,
        demoSuppliers: sups.filter((s) => s.is_demo === true).length,
        products: prods.length,
        demoProducts: demoProdIds.size,
        images: imgs.length,
        demoImages: imgs.filter((img) => demoProdIds.has(img.product_id)).length,
        coupons: coupons.length,
        demoCoupons: coupons.filter((c) => c.is_demo === true).length,
        reviews: revs.length,
        demoReviews: revs.filter((r) => r.is_demo === true).length,
        banners: bans.length,
        demoBanners: bans.filter((b) => b.is_demo === true).length,
      });

      const [
        tOrders,
        tSupOrders,
        tCourierSettle,
        tSupPay,
        tExpenses,
        allOrdersRows,
        allOrderItemsRows,
        allCustomersRows,
        allVariantsRows,
        allSupOrdersRows,
        allCourierSettleRows,
        allSettlementOrdersRows,
        allSupPayRows,
        allSupPayOrdersRows,
        allExpensesRows,
      ] = await Promise.all([
        safeCountTest('orders'),
        safeCountTest('supplier_orders'),
        safeCountTest('courier_settlements'),
        safeCountTest('supplier_payments'),
        safeCountTest('expenses'),
        safeSelectAll<{ id: string; customer_id?: string | null; is_void?: boolean | null }>('orders'),
        safeSelectAll<{ order_id: string; product_id?: string | null }>('order_items'),
        safeSelectAll<{ id: string; is_archived?: boolean | null }>('customers'),
        safeSelectAll<{ id: string; product_id: string }>('product_variants'),
        safeSelectAll<{ id: string; order_id: string; supplier_id?: string | null; is_void?: boolean | null }>('supplier_orders'),
        safeSelectAll<{ id: string; is_void?: boolean | null }>('courier_settlements'),
        safeSelectAll<{ order_id: string; is_void?: boolean | null }>('settlement_orders'),
        safeSelectAll<{ id: string; supplier_id?: string | null; is_void?: boolean | null }>('supplier_payments'),
        safeSelectAll<{ order_id: string; is_void?: boolean | null }>('supplier_payment_orders'),
        safeSelectAll<{ id: string; is_void?: boolean | null }>('expenses'),
      ]);

      setTestCounts({
        orders: tOrders,
        supplierOrders: tSupOrders,
        courierSettlements: tCourierSettle,
        supplierPayments: tSupPay,
        expenses: tExpenses,
      });

      const activeVariantsCount = allVariantsRows.filter((v) => activeProdIds.has(v.product_id)).length;

      setSnapshot({
        products: prods,
        variantsCount: activeVariantsCount,
        imagesCount: imgs.length,
        categories: cats,
        brands,
        suppliers: sups,
        couponsCount: coupons.length,
        reviewsCount: revs.length,
        bannersCount: bans.length,
        orders: allOrdersRows,
        orderItems: allOrderItemsRows,
        customers: allCustomersRows.filter((c) => !c.is_archived),
        supplierOrders: allSupOrdersRows,
        settlements: allCourierSettleRows,
        settlementOrders: allSettlementOrdersRows,
        supplierPayments: allSupPayRows,
        supplierPaymentOrders: allSupPayOrdersRows,
        expenses: allExpensesRows,
      });

      void safeCountAll;
    } catch {
      // Keep page resilient if any table query fails
    }
  }, []);

  useEffect(() => {
    void loadCounts();
  }, [loadCounts]);

  const invalidateStorefrontCaches = () => {
    clearHomeCache();
    invalidateCategoryCache();
    invalidateBrandCache();
  };

  const handleToggleDemoVisibility = async () => {
    if (!supabase || !isSuperAdmin || isDemoPurged || busyMode !== null) return;
    const prevValue = showDemoData;
    const nextValue = !prevValue;
    setOptimisticShowDemo(nextValue);
    setBusyMode('toggle');
    setLastResult(null);

    try {
      const { error } = await supabase
        .from('settings')
        .update({
          show_demo_data: nextValue,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (error) {
        if (isMissingColumnError(error, 'show_demo_data')) {
          setSchemaPending(true);
        }
        throw error;
      }

      invalidateStorefrontCaches();
      await refreshSettings();
      await logActivity('TOGGLE_DEMO_DATA', 'settings', '1', { show_demo_data: nextValue });

      const feedback = nextValue ? at('demoData.toggleSuccessOn') : at('demoData.toggleSuccessOff');
      setLastResult(feedback);
      showToast({
        type: 'success',
        title: nextValue ? at('demoData.statusOn') : at('demoData.statusOff'),
        description: feedback,
      });
    } catch (err: unknown) {
      setOptimisticShowDemo(prevValue);
      showToast({
        type: 'error',
        title: at('demoData.toggleError'),
        description: (err as Error)?.message,
      });
    } finally {
      setOptimisticShowDemo(null);
      setBusyMode(null);
    }
  };

  const runStrictClientDemoPurge = async (): Promise<PurgeDemoResponse> => {
    if (!supabase) return {};
    const client = supabase;

    // Strictly delete ONLY records with is_demo = true
    const { data: demoProds, error: prodErr } = await client
      .from('products')
      .select('id')
      .eq('is_demo', true);
    if (prodErr) throw prodErr;

    const allDemoProdIds = (demoProds ?? []).map((p) => p.id as string);
    let protectedProdIds = new Set<string>();
    if (allDemoProdIds.length > 0) {
      const { data: linkedItems } = await client
        .from('order_items')
        .select('product_id')
        .in('product_id', allDemoProdIds);
      protectedProdIds = new Set(
        (linkedItems ?? [])
          .map((item) => item.product_id as string | null)
          .filter((id): id is string => Boolean(id)),
      );
    }
    const deletableProdIds = allDemoProdIds.filter((id) => !protectedProdIds.has(id));

    const { data: delRevs } = await client
      .from('reviews')
      .delete()
      .eq('is_demo', true)
      .select('id');

    const { data: delCoupons } = await client
      .from('coupons')
      .delete()
      .eq('is_demo', true)
      .select('id');

    const { data: delBanners } = await client
      .from('banners')
      .delete()
      .eq('is_demo', true)
      .select('id');

    let deletedImagesCount = 0;
    let deletedProductsCount = 0;
    if (deletableProdIds.length > 0) {
      const { data: delImgs } = await client
        .from('product_images')
        .delete()
        .in('product_id', deletableProdIds)
        .select('id');
      deletedImagesCount = delImgs?.length ?? 0;

      await client.from('product_variants').delete().in('product_id', deletableProdIds);

      const { data: delProds, error: delProdErr } = await client
        .from('products')
        .delete()
        .in('id', deletableProdIds)
        .eq('is_demo', true)
        .select('id');
      if (delProdErr) throw delProdErr;
      deletedProductsCount = delProds?.length ?? 0;
    }

    // Protect any demo category, brand, or supplier referenced by remaining products/orders/payments
    const [{ data: remainingProds }, { data: linkedSupOrders }, { data: linkedSupPayments }] =
      await Promise.all([
        client.from('products').select('category_id, brand_id, supplier_id'),
        client.from('supplier_orders').select('supplier_id'),
        client.from('supplier_payments').select('supplier_id'),
      ]);

    const usedCatIds = new Set(
      (remainingProds ?? []).map((p) => p.category_id).filter(Boolean) as string[],
    );
    const usedBrandIds = new Set(
      (remainingProds ?? []).map((p) => p.brand_id).filter(Boolean) as string[],
    );
    const usedSupIds = new Set([
      ...((remainingProds ?? []).map((p) => p.supplier_id).filter(Boolean) as string[]),
      ...((linkedSupOrders ?? []).map((s) => s.supplier_id).filter(Boolean) as string[]),
      ...((linkedSupPayments ?? []).map((s) => s.supplier_id).filter(Boolean) as string[]),
    ]);

    const [{ data: demoCats }, { data: demoBrands }, { data: demoSups }] = await Promise.all([
      client.from('categories').select('id').eq('is_demo', true),
      client.from('brands').select('id').eq('is_demo', true),
      client.from('suppliers').select('id').eq('is_demo', true),
    ]);

    const delCatIds = (demoCats ?? []).map((c) => c.id as string).filter((id) => !usedCatIds.has(id));
    if (delCatIds.length > 0) {
      await client.from('categories').delete().in('id', delCatIds).eq('is_demo', true);
    }

    const delBrandIds = (demoBrands ?? [])
      .map((b) => b.id as string)
      .filter((id) => !usedBrandIds.has(id));
    if (delBrandIds.length > 0) {
      await client.from('brands').delete().in('id', delBrandIds).eq('is_demo', true);
    }

    const delSupIds = (demoSups ?? []).map((s) => s.id as string).filter((id) => !usedSupIds.has(id));
    if (delSupIds.length > 0) {
      await client.from('suppliers').delete().in('id', delSupIds).eq('is_demo', true);
    }

    const { error: settingsErr } = await client
      .from('settings')
      .update({
        show_demo_data: false,
        ...(hasPurgeColumn ? { demo_data_purged: true } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    if (settingsErr && isMissingColumnError(settingsErr, 'demo_data_purged')) {
      await client
        .from('settings')
        .update({ show_demo_data: false, updated_at: new Date().toISOString() })
        .eq('id', 1);
    }

    return {
      deleted: {
        products: deletedProductsCount,
        product_images: deletedImagesCount,
        banners: delBanners?.length ?? 0,
        coupons: delCoupons?.length ?? 0,
        reviews: delRevs?.length ?? 0,
        categories: delCatIds.length,
        brands: delBrandIds.length,
        suppliers: delSupIds.length,
      },
      skipped: {
        products: protectedProdIds.size,
        categories: (demoCats?.length ?? 0) - delCatIds.length,
        brands: (demoBrands?.length ?? 0) - delBrandIds.length,
        suppliers: (demoSups?.length ?? 0) - delSupIds.length,
      },
    };
  };

  const handlePermanentDeleteDemoData = async () => {
    if (!supabase || !isSuperAdmin || busyMode !== null) return;
    setShowRemoveModal(false);
    setBusyMode('remove');
    setLastResult(null);

    try {
      let result: PurgeDemoResponse = {};
      const { data: rpcData, error: rpcErr } = await supabase.rpc('purge_demo_data');

      if (rpcErr) {
        if (isRpcMissingError(rpcErr)) {
          result = await runStrictClientDemoPurge();
        } else {
          throw rpcErr;
        }
      } else {
        result = (rpcData ?? {}) as PurgeDemoResponse;
      }

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(LOCAL_PURGED_FALLBACK_KEY, '1');
        } catch {
          // Ignore storage quota errors
        }
      }
      setLocalPurgedFlag(true);

      invalidateStorefrontCaches();
      await refreshSettings();
      await loadCounts();
      await logActivity('PURGE_DEMO_DATA', 'settings', '1', {
        deleted: result.deleted ?? {},
        skipped: result.skipped ?? {},
      });

      const del = result.deleted ?? {};
      const skip = result.skipped ?? {};
      const skippedTotal =
        (skip.products ?? 0) +
        (skip.categories ?? 0) +
        (skip.brands ?? 0) +
        (skip.suppliers ?? 0);

      const deletedSummary =
        adminLang === 'bn'
          ? `${del.products ?? 0} টি পণ্য, ${del.product_images ?? 0} টি ছবি, ${del.banners ?? 0} টি ব্যানার, ${del.coupons ?? 0} টি কুপন, ${del.reviews ?? 0} টি রিভিউ ও ${del.categories ?? 0} টি ক্যাটাগরি মুছে ফেলা হয়েছে। আসল ডেটা সম্পূর্ণ অক্ষত আছে।`
          : `Deleted ${del.products ?? 0} products, ${del.product_images ?? 0} gallery images, ${del.banners ?? 0} banners, ${del.coupons ?? 0} coupons, ${del.reviews ?? 0} reviews, and ${del.categories ?? 0} categories. Real data remained untouched.`;

      const skippedSummary =
        skippedTotal > 0
          ? adminLang === 'bn'
            ? ` (আসল অর্ডার বা পণ্যের সাথে যুক্ত থাকায় ${skip.products ?? 0} টি পণ্য, ${skip.categories ?? 0} টি ক্যাটাগরি, ${skip.brands ?? 0} টি ব্র্যান্ড ও ${skip.suppliers ?? 0} টি সাপ্লায়ার সংরক্ষণ করা হয়েছে।)`
            : ` (Preserved ${skip.products ?? 0} products, ${skip.categories ?? 0} categories, ${skip.brands ?? 0} brands, and ${skip.suppliers ?? 0} suppliers linked to real records.)`
          : '';

      const fullMsg = `${deletedSummary}${skippedSummary}`;
      setLastResult(fullMsg);
      showToast({
        type: 'success',
        title: at('demoData.removeSuccess'),
        description: fullMsg,
      });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'ডেমো ডাটা মুছতে ব্যর্থ হয়েছে' : 'Failed to delete demo data',
        description: (err as Error)?.message,
      });
    } finally {
      setBusyMode(null);
    }
  };

  const handlePurgeTestData = async () => {
    if (!supabase || !isSuperAdmin || busyMode !== null) return;
    setShowPurgeTestModal(false);
    setBusyMode('purge_test');
    setLastResult(null);
    setLastResetBreakdown(null);

    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('purge_test_data');
      if (rpcErr) {
        const nowIso = new Date().toISOString();
        const voidReason = 'টেস্ট ডেটা পরিষ্কার (is_test = true)';
        await supabase
          .from('supplier_orders')
          .update({
            is_void: true,
            status: 'cancelled',
            void_reason: voidReason,
            voided_at: nowIso,
            voided_by: user?.id || null,
          })
          .eq('is_test', true)
          .eq('is_void', false);
        await supabase
          .from('supplier_payments')
          .update({
            is_void: true,
            void_reason: voidReason,
            voided_at: nowIso,
            voided_by: user?.id || null,
          })
          .eq('is_test', true)
          .eq('is_void', false);
        await supabase
          .from('courier_settlements')
          .update({
            is_void: true,
            void_reason: voidReason,
            voided_at: nowIso,
            voided_by: user?.id || null,
          })
          .eq('is_test', true)
          .eq('is_void', false);
        await supabase
          .from('expenses')
          .update({
            is_void: true,
            void_reason: voidReason,
            voided_at: nowIso,
            voided_by: user?.id || null,
          })
          .eq('is_test', true)
          .eq('is_void', false);

        const testOrderIdsRes = await supabase.from('orders').select('id').eq('is_test', true);
        const testOrderIds = (testOrderIdsRes.data ?? []).map((r) => r.id as string);

        if (testOrderIds.length > 0) {
          const { data: finRefs } = await supabase
            .from('supplier_orders')
            .select('order_id')
            .in('order_id', testOrderIds);
          const finIds = new Set((finRefs ?? []).map((r) => r.order_id as string));
          const deletableIds = testOrderIds.filter((id) => !finIds.has(id));
          if (deletableIds.length > 0) {
            await supabase.from('order_status_history').delete().in('order_id', deletableIds);
            await supabase.from('order_items').delete().in('order_id', deletableIds);
            await supabase.from('orders').delete().in('id', deletableIds);
          }
          if (finIds.size > 0) {
            await supabase
              .from('orders')
              .update({
                is_void: true,
                void_reason: voidReason,
                voided_at: nowIso,
                voided_by: user?.id || null,
              })
              .in('id', Array.from(finIds));
          }
        }
      }

      await loadCounts();
      await logActivity('PURGE_TEST_DATA', 'orders', null, { rpc_result: rpcData ?? 'fallback' });

      const msg =
        adminLang === 'bn'
          ? 'সব টেস্ট/ডামি (is_test = true) অর্ডার, সেটেলমেন্ট, পেমেন্ট ও খরচ পরিষ্কার/ভয়েড করা হয়েছে।'
          : 'All test records marked with is_test = true have been cleared or voided.';
      setLastResult(msg);
      showToast({
        type: 'success',
        title: adminLang === 'bn' ? 'টেস্ট ডেটা পরিষ্কার হয়েছে' : 'Test Data Cleared',
        description: msg,
      });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'টেস্ট ডেটা মুছতে ব্যর্থ' : 'Failed to purge test data',
        description: mapFactoryResetErrorMessage(err, at),
      });
    } finally {
      setBusyMode(null);
    }
  };

  // Fetch backup snapshot of selected Factory Reset tables
  const fetchSelectedBackupTables = async (): Promise<Record<string, unknown[]>> => {
    if (!supabase) return {};
    const client = supabase;
    const safeFetch = async (table: string): Promise<unknown[]> => {
      try {
        const { data, error } = await client.from(table).select('*');
        if (error) return [];
        return data ?? [];
      } catch {
        return [];
      }
    };

    const tasks: Array<Promise<[string, unknown[]]>> = [];
    const queueTable = (table: string) => {
      tasks.push(safeFetch(table).then((rows) => [table, rows]));
    };

    if (resetTargets.products) {
      queueTable('products');
      queueTable('product_variants');
      queueTable('product_images');
    }
    if (resetTargets.categories) queueTable('categories');
    if (resetTargets.brands) queueTable('brands');
    if (resetTargets.suppliers) queueTable('suppliers');
    if (resetTargets.coupons) queueTable('coupons');
    if (resetTargets.reviews) queueTable('reviews');
    if (resetTargets.banners) queueTable('banners');
    if (resetTargets.orders) {
      queueTable('orders');
      queueTable('order_items');
      queueTable('order_status_history');
    }
    if (resetTargets.customers) queueTable('customers');
    if (resetTargets.supplier_orders) queueTable('supplier_orders');
    if (resetTargets.courier_settlements) {
      queueTable('courier_settlements');
      queueTable('settlement_orders');
    }
    if (resetTargets.supplier_payments) {
      queueTable('supplier_payments');
      queueTable('supplier_payment_orders');
    }
    if (resetTargets.expenses) queueTable('expenses');

    const entries = await Promise.all(tasks);
    return Object.fromEntries(entries);
  };

  const handleDownloadBackup = async (format: 'json' | 'csv') => {
    if (!supabase || backupBusy !== null) return;
    const anySelected = Object.values(resetTargets).some(Boolean);
    if (!anySelected) {
      showToast({ type: 'warning', title: at('demoData.noTargetSelected') });
      return;
    }

    setBackupBusy(format);
    try {
      const snapshot = await fetchSelectedBackupTables();
      const dateStr = new Date().toISOString().slice(0, 10);

      if (format === 'json') {
        const payload = {
          exported_at: new Date().toISOString(),
          source: 'martbari-factory-reset-backup',
          tables: snapshot,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: 'application/json;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `martbari-backup-${dateStr}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const flatRows: Array<{ table: string; id: string; summary: string; data_json: string }> =
          [];
        Object.entries(snapshot).forEach(([table, rows]) => {
          rows.forEach((r) => {
            const rec = (r ?? {}) as Record<string, unknown>;
            const summary = String(
              rec.order_number ||
                rec.voucher_no ||
                rec.name_en ||
                rec.name ||
                rec.code ||
                rec.title ||
                rec.customer_name ||
                rec.sku ||
                '',
            );
            flatRows.push({
              table,
              id: String(rec.id ?? ''),
              summary,
              data_json: JSON.stringify(rec),
            });
          });
        });

        if (flatRows.length === 0) {
          flatRows.push({
            table: 'empty',
            id: '-',
            summary: 'No records found in selected tables',
            data_json: '{}',
          });
        }
        exportToCsv(`martbari-backup-${dateStr}.csv`, flatRows, [
          { key: 'table', header: 'Table' },
          { key: 'id', header: 'Record ID' },
          { key: 'summary', header: 'Name / Code / Order #' },
          { key: 'data_json', header: 'Full Record JSON' },
        ]);
      }

      showToast({ type: 'success', title: at('demoData.backupSuccess') });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: adminLang === 'bn' ? 'ব্যাকআপ ডাউনলোড ব্যর্থ' : 'Backup export failed',
        description: (err as Error)?.message,
      });
    } finally {
      setBackupBusy(null);
    }
  };

  const runClientFactoryResetFallback = async (
    targets: FactoryResetTargets,
  ): Promise<FactoryResetBreakdown> => {
    if (!supabase) {
      return { deleted: {}, voided: {}, archived: {}, archiveReasons: [] };
    }
    const client = supabase;
    const nowIso = new Date().toISOString();
    const voidReason = 'ফ্যাক্টরি রিসেট: টেস্ট/ডেমো ডেটা';

    const deleted: Record<string, number> = {};
    const voided: Record<string, number> = {};
    const archived: Record<string, number> = {};
    const archiveReasons: string[] = [];

    const checkMigrationErr = (err: unknown) => {
      if (!err) return;
      const msg = ((err as { message?: string }).message || '').toLowerCase();
      if (
        isMissingColumnError(err, 'is_void') ||
        isMissingColumnError(err, 'is_archived') ||
        msg.includes('column') ||
        msg.includes('does not exist')
      ) {
        throw new Error('SQL_MIGRATION_REQUIRED');
      }
      throw err;
    };

    const voidTableRows = async (
      table: string,
      extraPatch: Record<string, unknown> = {},
    ): Promise<number> => {
      const { data: rows, error: selErr } = await client.from(table).select('*');
      if (selErr) throw selErr;
      const activeIds = (rows ?? [])
        .filter((r) => !(r as { is_void?: boolean | null }).is_void)
        .map((r) => (r as { id: string }).id);
      if (activeIds.length === 0) return 0;

      const { error: updErr } = await client
        .from(table)
        .update({
          is_void: true,
          void_reason: voidReason,
          voided_at: nowIso,
          voided_by: user?.id || null,
          ...extraPatch,
        })
        .in('id', activeIds);
      if (updErr) checkMigrationErr(updErr);
      return activeIds.length;
    };

    // 1–4. Void financial ledger tables strictly (NEVER call .delete() on trigger-protected tables)
    if (targets.courier_settlements) {
      await voidTableRows('settlement_orders').catch((e) => {
        checkMigrationErr(e);
        return 0;
      });
      voided.courier_settlements = await voidTableRows('courier_settlements');
    }
    if (targets.supplier_payments) {
      await voidTableRows('supplier_payment_orders').catch((e) => {
        checkMigrationErr(e);
        return 0;
      });
      voided.supplier_payments = await voidTableRows('supplier_payments');
    }
    if (targets.supplier_orders) {
      voided.supplier_orders = await voidTableRows('supplier_orders', {
        status: 'cancelled',
        updated_at: nowIso,
      });
    }
    if (targets.expenses) {
      voided.expenses = await voidTableRows('expenses');
    }

    // 5. Orders: void orders referenced by any financial ledger table; delete pure non-financial orders
    if (targets.orders) {
      const [{ data: allOrds }, { data: soRefs }, { data: stRefs }, { data: spoRefs }] =
        await Promise.all([
          client.from('orders').select('*'),
          client.from('supplier_orders').select('order_id'),
          client.from('settlement_orders').select('order_id'),
          client.from('supplier_payment_orders').select('order_id'),
        ]);

      const finOrderIds = new Set<string>();
      (soRefs ?? []).forEach((r) => r.order_id && finOrderIds.add(r.order_id as string));
      (stRefs ?? []).forEach((r) => r.order_id && finOrderIds.add(r.order_id as string));
      (spoRefs ?? []).forEach((r) => r.order_id && finOrderIds.add(r.order_id as string));

      const ordsList = (allOrds ?? []) as Array<{ id: string; is_void?: boolean | null }>;
      const toVoidIds = ordsList
        .filter((o) => finOrderIds.has(o.id) && !o.is_void)
        .map((o) => o.id);
      const toDeleteIds = ordsList.filter((o) => !finOrderIds.has(o.id)).map((o) => o.id);

      if (toVoidIds.length > 0) {
        const { error: voidOrdErr } = await client
          .from('orders')
          .update({
            is_void: true,
            void_reason: voidReason,
            voided_at: nowIso,
            voided_by: user?.id || null,
            updated_at: nowIso,
          })
          .in('id', toVoidIds);
        if (voidOrdErr) checkMigrationErr(voidOrdErr);
      }
      voided.orders = toVoidIds.length;

      if (toDeleteIds.length > 0) {
        await client.from('order_status_history').delete().in('order_id', toDeleteIds);
        await client.from('order_items').delete().in('order_id', toDeleteIds);
        const { data: delOrds, error: delOrdErr } = await client
          .from('orders')
          .delete()
          .in('id', toDeleteIds)
          .select('id');
        if (delOrdErr) throw delOrdErr;
        deleted.orders = delOrds?.length ?? 0;
      } else {
        deleted.orders = 0;
      }
    }

    // 6. Customers: delete unreferenced; archive linked to kept/voided orders
    if (targets.customers) {
      const [{ data: custRows }, { data: remOrds }] = await Promise.all([
        client.from('customers').select('*'),
        client.from('orders').select('customer_id'),
      ]);
      const linkedCustIds = new Set(
        (remOrds ?? []).map((o) => o.customer_id as string | null).filter(Boolean) as string[],
      );
      const custList = (custRows ?? []) as Array<{ id: string; is_archived?: boolean | null }>;
      const delCustIds = custList.filter((c) => !linkedCustIds.has(c.id)).map((c) => c.id);
      const archCustIds = custList
        .filter((c) => linkedCustIds.has(c.id) && !c.is_archived)
        .map((c) => c.id);

      if (delCustIds.length > 0) {
        const { data: dCust } = await client
          .from('customers')
          .delete()
          .in('id', delCustIds)
          .select('id');
        deleted.customers = dCust?.length ?? 0;
      } else {
        deleted.customers = 0;
      }
      if (archCustIds.length > 0) {
        const { error: aCustErr } = await client
          .from('customers')
          .update({ is_archived: true, total_orders: 0, total_spent: 0 })
          .in('id', archCustIds);
        if (aCustErr) checkMigrationErr(aCustErr);
        archived.customers = archCustIds.length;
        archiveReasons.push(
          adminLang === 'bn'
            ? `${archCustIds.length} জন কাস্টমার ভয়েড হওয়া আর্থিক অর্ডারের সাথে যুক্ত থাকায় আর্কাইভ করা হয়েছে।`
            : `${archCustIds.length} customer(s) linked to voided financial orders were archived.`,
        );
      }
    }

    // 7. Reviews, Coupons, Banners
    const wipeSimple = async (table: string): Promise<number> => {
      const { data, error } = await client
        .from(table)
        .delete()
        .not('id', 'is', null)
        .select('id');
      if (error) throw error;
      return data?.length ?? 0;
    };

    if (targets.reviews) deleted.reviews = await wipeSimple('reviews');
    if (targets.coupons) deleted.coupons = await wipeSimple('coupons');
    if (targets.banners) deleted.banners = await wipeSimple('banners');

    // 8. Products, Variants & Images (archive if referenced by remaining order_items)
    if (targets.products) {
      const [{ data: prodRows }, { data: itemRefs }] = await Promise.all([
        client.from('products').select('*'),
        client.from('order_items').select('product_id'),
      ]);
      const linkedProdIds = new Set(
        (itemRefs ?? []).map((r) => r.product_id as string | null).filter(Boolean) as string[],
      );
      const prodList = (prodRows ?? []) as Array<{
        id: string;
        is_active?: boolean;
        is_archived?: boolean | null;
      }>;
      const delProdIds = prodList.filter((p) => !linkedProdIds.has(p.id)).map((p) => p.id);
      const archProdIds = prodList
        .filter((p) => linkedProdIds.has(p.id) && (p.is_active || !p.is_archived))
        .map((p) => p.id);

      if (delProdIds.length > 0) {
        const { data: dImg } = await client
          .from('product_images')
          .delete()
          .in('product_id', delProdIds)
          .select('id');
        deleted.product_images = dImg?.length ?? 0;
        const { data: dVar } = await client
          .from('product_variants')
          .delete()
          .in('product_id', delProdIds)
          .select('id');
        deleted.product_variants = dVar?.length ?? 0;
        const { data: dProd, error: dProdErr } = await client
          .from('products')
          .delete()
          .in('id', delProdIds)
          .select('id');
        if (dProdErr) throw dProdErr;
        deleted.products = dProd?.length ?? 0;
      } else {
        deleted.products = 0;
      }

      if (archProdIds.length > 0) {
        await client
          .from('product_variants')
          .update({ is_active: false })
          .in('product_id', archProdIds);
        const { error: aProdErr } = await client
          .from('products')
          .update({ is_active: false, is_archived: true, updated_at: nowIso })
          .in('id', archProdIds);
        if (aProdErr) checkMigrationErr(aProdErr);
        archived.products = archProdIds.length;
        archiveReasons.push(
          adminLang === 'bn'
            ? `${archProdIds.length}টি পণ্য ভয়েড হওয়া আর্থিক অর্ডারের সাথে যুক্ত থাকায় ডিলিট না করে আর্কাইভ করা হয়েছে।`
            : `${archProdIds.length} product(s) linked to voided financial orders were archived instead of deleted.`,
        );
      }
    }

    // 9–11. Categories, Brands, Suppliers (delete unused, archive linked)
    const [{ data: remProds }, { data: remSupOrds }, { data: remSupPays }] = await Promise.all([
      client.from('products').select('category_id, brand_id, supplier_id'),
      client.from('supplier_orders').select('supplier_id'),
      client.from('supplier_payments').select('supplier_id'),
    ]);

    if (targets.categories) {
      await client.from('categories').update({ parent_id: null }).not('parent_id', 'is', null);
      const usedCatIds = new Set(
        (remProds ?? []).map((p) => p.category_id as string | null).filter(Boolean) as string[],
      );
      const { data: catRows } = await client.from('categories').select('*');
      const catList = (catRows ?? []) as Array<{
        id: string;
        is_active?: boolean;
        is_archived?: boolean | null;
      }>;
      const delCatIds = catList.filter((c) => !usedCatIds.has(c.id)).map((c) => c.id);
      const archCatIds = catList
        .filter((c) => usedCatIds.has(c.id) && (c.is_active || !c.is_archived))
        .map((c) => c.id);

      if (delCatIds.length > 0) {
        const { data: dCat } = await client.from('categories').delete().in('id', delCatIds).select('id');
        deleted.categories = dCat?.length ?? 0;
      }
      if (archCatIds.length > 0) {
        const { error: aCatErr } = await client
          .from('categories')
          .update({ is_active: false, is_archived: true })
          .in('id', archCatIds);
        if (aCatErr) checkMigrationErr(aCatErr);
        archived.categories = archCatIds.length;
      }
    }

    if (targets.brands) {
      const usedBrandIds = new Set(
        (remProds ?? []).map((p) => p.brand_id as string | null).filter(Boolean) as string[],
      );
      const { data: brandRows } = await client.from('brands').select('*');
      const brandList = (brandRows ?? []) as Array<{
        id: string;
        is_active?: boolean;
        is_archived?: boolean | null;
      }>;
      const delBrandIds = brandList.filter((b) => !usedBrandIds.has(b.id)).map((b) => b.id);
      const archBrandIds = brandList
        .filter((b) => usedBrandIds.has(b.id) && (b.is_active || !b.is_archived))
        .map((b) => b.id);

      if (delBrandIds.length > 0) {
        const { data: dBr } = await client.from('brands').delete().in('id', delBrandIds).select('id');
        deleted.brands = dBr?.length ?? 0;
      }
      if (archBrandIds.length > 0) {
        const { error: aBrErr } = await client
          .from('brands')
          .update({ is_active: false, is_archived: true })
          .in('id', archBrandIds);
        if (aBrErr) checkMigrationErr(aBrErr);
        archived.brands = archBrandIds.length;
      }
    }

    if (targets.suppliers) {
      const usedSupIds = new Set<string>();
      (remProds ?? []).forEach((p) => p.supplier_id && usedSupIds.add(p.supplier_id as string));
      (remSupOrds ?? []).forEach((s) => s.supplier_id && usedSupIds.add(s.supplier_id as string));
      (remSupPays ?? []).forEach((s) => s.supplier_id && usedSupIds.add(s.supplier_id as string));

      const { data: supRows } = await client.from('suppliers').select('*');
      const supList = (supRows ?? []) as Array<{
        id: string;
        is_active?: boolean;
        is_archived?: boolean | null;
      }>;
      const delSupIds = supList.filter((s) => !usedSupIds.has(s.id)).map((s) => s.id);
      const archSupIds = supList
        .filter((s) => usedSupIds.has(s.id) && (s.is_active || !s.is_archived))
        .map((s) => s.id);

      if (delSupIds.length > 0) {
        const { data: dSup } = await client.from('suppliers').delete().in('id', delSupIds).select('id');
        deleted.suppliers = dSup?.length ?? 0;
      }
      if (archSupIds.length > 0) {
        const { error: aSupErr } = await client
          .from('suppliers')
          .update({ is_active: false, is_archived: true })
          .in('id', archSupIds);
        if (aSupErr) checkMigrationErr(aSupErr);
        archived.suppliers = archSupIds.length;
        archiveReasons.push(
          adminLang === 'bn'
            ? `${archSupIds.length} জন সাপ্লায়ার ভয়েড হওয়া লেজার বা পণ্যের সাথে যুক্ত থাকায় ডিলিট না করে আর্কাইভ করা হয়েছে।`
            : `${archSupIds.length} supplier(s) linked to voided ledger entries or archived products were archived.`,
        );
      }
    }

    return { deleted, voided, archived, archiveReasons };
  };

  const handleConfirmFactoryReset = async () => {
    if (!supabase || !isSuperAdmin || busyMode !== null) return;
    if (resetConfirmText.trim() !== 'DELETE') return;
    if (!Object.values(resetTargets).some(Boolean)) {
      showToast({ type: 'warning', title: at('demoData.noTargetSelected') });
      return;
    }

    setBusyMode('factory_reset');
    setLastResult(null);
    setLastResetBreakdown(null);

    try {
      let breakdown: FactoryResetBreakdown = {
        deleted: {},
        voided: {},
        archived: {},
        archiveReasons: [],
      };
      const { data: rpcData, error: rpcErr } = await supabase.rpc('factory_reset_data', {
        p_targets: resetTargets,
      });

      if (rpcErr) {
        if (isRpcMissingError(rpcErr, 'factory_reset_data')) {
          breakdown = await runClientFactoryResetFallback(resetTargets);
        } else {
          throw rpcErr;
        }
      } else {
        const parsed = (rpcData ?? {}) as {
          deleted?: Record<string, number>;
          voided?: Record<string, number>;
          archived?: Record<string, number>;
          archive_reasons?: Array<{ reason_bn?: string; reason_en?: string }>;
        };
        breakdown = {
          deleted: parsed.deleted ?? {},
          voided: parsed.voided ?? {},
          archived: parsed.archived ?? {},
          archiveReasons: (parsed.archive_reasons ?? [])
            .map((r) => (adminLang === 'bn' ? r.reason_bn : r.reason_en) || '')
            .filter(Boolean),
        };
      }

      setShowFactoryResetModal(false);
      setResetConfirmText('');

      invalidateStorefrontCaches();
      await loadCounts();
      await logActivity('FACTORY_RESET', 'settings', '1', {
        targets: resetTargets,
        deleted: breakdown.deleted,
        voided: breakdown.voided,
        archived: breakdown.archived,
      });

      const totalDeleted = Object.values(breakdown.deleted).reduce((acc, n) => acc + (Number(n) || 0), 0);
      const totalVoided = Object.values(breakdown.voided).reduce((acc, n) => acc + (Number(n) || 0), 0);
      const totalArchived = Object.values(breakdown.archived).reduce((acc, n) => acc + (Number(n) || 0), 0);

      setLastResetBreakdown(breakdown);
      const summaryMsg =
        adminLang === 'bn'
          ? `ফ্যাক্টরি রিসেট সম্পন্ন — ডিলিট: ${totalDeleted}টি, ভয়েড: ${totalVoided}টি, আর্কাইভ: ${totalArchived}টি। সব ড্যাশবোর্ড, রিপোর্ট ও লেজার পরিষ্কার হয়েছে এবং সেটিংস ও অ্যাডমিন অ্যাকাউন্ট সম্পূর্ণ অক্ষত আছে।`
          : `Factory reset completed — Deleted: ${totalDeleted}, Voided: ${totalVoided}, Archived: ${totalArchived}. Dashboards & ledgers are reset while settings & admin accounts remain intact.`;
      setLastResult(summaryMsg);
      showToast({
        type: 'success',
        title: at('demoData.factoryResetSuccessTitle'),
        description: summaryMsg,
      });
    } catch (err: unknown) {
      const friendlyMsg = mapFactoryResetErrorMessage(err, at);
      showToast({
        type: 'error',
        title: at('demoData.factoryResetErrorTitle'),
        description: friendlyMsg,
      });
    } finally {
      setBusyMode(null);
    }
  };

  const totalDemoRecords = counts
    ? counts.demoCategories +
      counts.demoBrands +
      counts.demoSuppliers +
      counts.demoProducts +
      counts.demoImages +
      counts.demoCoupons +
      counts.demoReviews +
      counts.demoBanners
    : 0;

  const totalTestRecords =
    testCounts.orders +
    testCounts.supplierOrders +
    testCounts.courierSettlements +
    testCounts.supplierPayments +
    testCounts.expenses;

  const summaryCards = [
    {
      label: at('nav.categories'),
      total: counts?.categories,
      demo: counts?.demoCategories,
    },
    {
      label: at('nav.brands'),
      total: counts?.brands,
      demo: counts?.demoBrands,
    },
    {
      label: at('nav.products'),
      total: counts?.products,
      demo: counts?.demoProducts,
    },
    {
      label: at('demoData.galleryImagesLabel'),
      total: counts?.images,
      demo: counts?.demoImages,
    },
    {
      label: at('nav.banners'),
      total: counts?.banners,
      demo: counts?.demoBanners,
    },
  ];

  const deleteBreakdownItems = [
    { label: at('nav.categories'), count: counts?.demoCategories ?? 0 },
    { label: at('nav.brands'), count: counts?.demoBrands ?? 0 },
    { label: at('demoData.suppliersLabel'), count: counts?.demoSuppliers ?? 0 },
    { label: at('nav.products'), count: counts?.demoProducts ?? 0 },
    { label: at('demoData.galleryImagesLabel'), count: counts?.demoImages ?? 0 },
    { label: at('demoData.couponsLabel'), count: counts?.demoCoupons ?? 0 },
    { label: at('demoData.reviewsLabel'), count: counts?.demoReviews ?? 0 },
    { label: at('nav.banners'), count: counts?.demoBanners ?? 0 },
  ];

  // Live preview of Delete vs Void vs Archive per entity based on current DB relationships & selection
  const factoryPreview = React.useMemo(() => {
    const finOrderIds = new Set<string>();
    snapshot.supplierOrders.forEach((so) => so.order_id && finOrderIds.add(so.order_id));
    snapshot.settlementOrders.forEach((st) => st.order_id && finOrderIds.add(st.order_id));
    snapshot.supplierPaymentOrders.forEach((spo) => spo.order_id && finOrderIds.add(spo.order_id));

    const activeOrders = snapshot.orders.filter((o) => !o.is_void);
    const activeFinOrders = activeOrders.filter((o) => finOrderIds.has(o.id)).length;
    const activeNonFinOrders = activeOrders.length - activeFinOrders;

    const keptOrderIds = new Set(
      snapshot.orders
        .filter((o) => !resetTargets.orders || finOrderIds.has(o.id))
        .map((o) => o.id),
    );
    const linkedProdIds = new Set(
      snapshot.orderItems
        .filter((oi) => keptOrderIds.has(oi.order_id) && oi.product_id)
        .map((oi) => oi.product_id as string),
    );

    const activeProducts = snapshot.products;
    const archiveProducts = resetTargets.products
      ? activeProducts.filter((p) => linkedProdIds.has(p.id)).length
      : activeProducts.length;
    const deleteProducts = resetTargets.products ? activeProducts.length - archiveProducts : 0;

    const keptProducts = activeProducts.filter((p) => !resetTargets.products || linkedProdIds.has(p.id));
    const keptCatIds = new Set(keptProducts.map((p) => p.category_id).filter(Boolean) as string[]);
    const keptBrandIds = new Set(keptProducts.map((p) => p.brand_id).filter(Boolean) as string[]);

    const linkedSupIds = new Set<string>();
    keptProducts.forEach((p) => p.supplier_id && linkedSupIds.add(p.supplier_id));
    snapshot.supplierOrders.forEach((so) => so.supplier_id && linkedSupIds.add(so.supplier_id));
    snapshot.supplierPayments.forEach((sp) => sp.supplier_id && linkedSupIds.add(sp.supplier_id));

    const archiveCats = snapshot.categories.filter((c) => keptCatIds.has(c.id)).length;
    const deleteCats = snapshot.categories.length - archiveCats;

    const archiveBrands = snapshot.brands.filter((b) => keptBrandIds.has(b.id)).length;
    const deleteBrands = snapshot.brands.length - archiveBrands;

    const archiveSups = snapshot.suppliers.filter((s) => linkedSupIds.has(s.id)).length;
    const deleteSups = snapshot.suppliers.length - archiveSups;

    const keptCustIds = new Set(
      snapshot.orders
        .filter((o) => keptOrderIds.has(o.id) && o.customer_id)
        .map((o) => o.customer_id as string),
    );
    const archiveCusts = snapshot.customers.filter((c) => keptCustIds.has(c.id)).length;
    const deleteCusts = snapshot.customers.length - archiveCusts;

    const activeSupOrders = snapshot.supplierOrders.filter((r) => !r.is_void).length;
    const activeSettlements = snapshot.settlements.filter((r) => !r.is_void).length;
    const activeSupPays = snapshot.supplierPayments.filter((r) => !r.is_void).length;
    const activeExpenses = snapshot.expenses.filter((r) => !r.is_void).length;

    const map: Record<FactoryResetTargetKey, TargetPreviewCounts> = {
      products: {
        deleteCount: deleteProducts,
        voidCount: 0,
        archiveCount: resetTargets.products ? archiveProducts : 0,
      },
      categories: { deleteCount: deleteCats, voidCount: 0, archiveCount: archiveCats },
      brands: { deleteCount: deleteBrands, voidCount: 0, archiveCount: archiveBrands },
      suppliers: { deleteCount: deleteSups, voidCount: 0, archiveCount: archiveSups },
      coupons: { deleteCount: snapshot.couponsCount, voidCount: 0, archiveCount: 0 },
      reviews: { deleteCount: snapshot.reviewsCount, voidCount: 0, archiveCount: 0 },
      banners: { deleteCount: snapshot.bannersCount, voidCount: 0, archiveCount: 0 },
      orders: { deleteCount: activeNonFinOrders, voidCount: activeFinOrders, archiveCount: 0 },
      customers: { deleteCount: deleteCusts, voidCount: 0, archiveCount: archiveCusts },
      supplier_orders: { deleteCount: 0, voidCount: activeSupOrders, archiveCount: 0 },
      courier_settlements: { deleteCount: 0, voidCount: activeSettlements, archiveCount: 0 },
      supplier_payments: { deleteCount: 0, voidCount: activeSupPays, archiveCount: 0 },
      expenses: { deleteCount: 0, voidCount: activeExpenses, archiveCount: 0 },
    };
    return map;
  }, [snapshot, resetTargets.products, resetTargets.orders]);

  const factoryResetChecklist: Array<{
    key: FactoryResetTargetKey;
    label: string;
    mode: 'delete' | 'void' | 'archive_or_delete' | 'mixed_order';
    preview: TargetPreviewCounts;
    subCountLabel?: string;
  }> = [
    {
      key: 'products',
      label: at('demoData.factoryResetProductsLabel'),
      mode: 'archive_or_delete',
      preview: factoryPreview.products,
      subCountLabel:
        adminLang === 'bn'
          ? `${snapshot.variantsCount} ভ্যারিয়েন্ট, ${snapshot.imagesCount} ছবি`
          : `${snapshot.variantsCount} variants, ${snapshot.imagesCount} images`,
    },
    {
      key: 'categories',
      label: at('nav.categories'),
      mode: 'archive_or_delete',
      preview: factoryPreview.categories,
    },
    {
      key: 'brands',
      label: at('nav.brands'),
      mode: 'archive_or_delete',
      preview: factoryPreview.brands,
    },
    {
      key: 'suppliers',
      label: at('demoData.suppliersLabel'),
      mode: 'archive_or_delete',
      preview: factoryPreview.suppliers,
    },
    { key: 'coupons', label: at('demoData.couponsLabel'), mode: 'delete', preview: factoryPreview.coupons },
    { key: 'reviews', label: at('demoData.reviewsLabel'), mode: 'delete', preview: factoryPreview.reviews },
    { key: 'banners', label: at('nav.banners'), mode: 'delete', preview: factoryPreview.banners },
    {
      key: 'orders',
      label: at('demoData.factoryResetOrdersLabel'),
      mode: 'mixed_order',
      preview: factoryPreview.orders,
    },
    {
      key: 'customers',
      label: at('demoData.factoryResetCustomersLabel'),
      mode: 'archive_or_delete',
      preview: factoryPreview.customers,
    },
    {
      key: 'supplier_orders',
      label: at('demoData.factoryResetSupOrdersLabel'),
      mode: 'void',
      preview: factoryPreview.supplier_orders,
    },
    {
      key: 'courier_settlements',
      label: at('demoData.factoryResetSettlementsLabel'),
      mode: 'void',
      preview: factoryPreview.courier_settlements,
    },
    {
      key: 'supplier_payments',
      label: at('demoData.factoryResetSupPayLabel'),
      mode: 'void',
      preview: factoryPreview.supplier_payments,
    },
    {
      key: 'expenses',
      label: at('demoData.factoryResetExpensesLabel'),
      mode: 'void',
      preview: factoryPreview.expenses,
    },
  ];

  const totalFactoryRecords = factoryResetChecklist.reduce(
    (acc, item) =>
      acc + item.preview.deleteCount + item.preview.voidCount + item.preview.archiveCount,
    0,
  );
  const selectedTotals = factoryResetChecklist
    .filter((item) => resetTargets[item.key])
    .reduce(
      (acc, item) => ({
        del: acc.del + item.preview.deleteCount,
        voided: acc.voided + item.preview.voidCount,
        arch: acc.arch + item.preview.archiveCount,
      }),
      { del: 0, voided: 0, arch: 0 },
    );

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] dark:text-slate-100">
            {at('demoData.title')}
          </h1>
          <p className="mt-1 text-sm text-[#5B6577] dark:text-slate-400">{at('demoData.subtitle')}</p>
        </div>

        <Link to="/admin/products/new" className="shrink-0">
          <Button
            size="sm"
            variant="primary"
            className="min-h-[40px]"
            leftIcon={<Plus className="h-4 w-4" />}
          >
            {at('demoData.addRealProductBtn')}
          </Button>
        </Link>
      </div>

      {/* Non-code plain status message if schema sync is pending */}
      {schemaPending && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-200">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">{at('demoData.schemaSetupNotice')}</p>
        </div>
      )}

      {/* TOP SECTION: One-Click Demo Toggle & Status (or Permanently Purged Notice) */}
      {isDemoPurged ? (
        <div className="rounded-2xl border border-[#17263E]/15 dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#131E33] p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#17263E] dark:bg-[#182640] text-white">
                <EyeOff className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
                    {at('demoData.purgedBannerTitle')}
                  </h2>
                  <span className="inline-flex items-center rounded-lg bg-[#64748B]/15 dark:bg-slate-700/40 px-2.5 py-0.5 text-xs font-bold text-[#475569] dark:text-slate-300">
                    {at('demoData.statusOff')}
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#5B6577] dark:text-slate-400 max-w-2xl">
                  {at('demoData.purgedBannerDesc')}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'rounded-2xl border p-5 sm:p-6 transition-colors',
            showDemoData
              ? 'border-[#16A34A]/30 dark:border-emerald-500/30 bg-gradient-to-br from-[#F0FDF4]/70 to-white dark:from-emerald-950/30 dark:to-[#131E33]'
              : 'border-[#17263E]/12 dark:border-[#23334F] bg-white dark:bg-[#131E33] shadow-xs',
          )}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl',
                  showDemoData ? 'bg-[#16A34A] text-white' : 'bg-[#64748B] dark:bg-[#1E2E4A] text-white',
                )}
              >
                {showDemoData ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-[#0F1A2C] dark:text-slate-100">
                    {at('demoData.toggleTitle')}
                  </h2>
                  <span
                    className={cn(
                      'inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold',
                      showDemoData
                        ? 'bg-[#16A34A]/15 dark:bg-emerald-500/20 text-[#16A34A] dark:text-emerald-300'
                        : 'bg-[#64748B]/15 dark:bg-slate-700/40 text-[#475569] dark:text-slate-300',
                    )}
                  >
                    {showDemoData ? at('demoData.statusOn') : at('demoData.statusOff')}
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#5B6577] dark:text-slate-400 max-w-2xl">
                  {showDemoData ? at('demoData.toggleOnDesc') : at('demoData.toggleOffDesc')}
                </p>
                {!isSuperAdmin && (
                  <p className="mt-1.5 text-xs font-medium text-[#D95F18] dark:text-[#FF8A47]">
                    {at('demoData.adminOnlyToggle')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={showDemoData}
                disabled={!isSuperAdmin || busyMode !== null}
                onClick={handleToggleDemoVisibility}
                aria-label={at('demoData.toggleTitle')}
                className={cn(
                  'relative inline-flex h-9 w-16 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
                  showDemoData
                    ? 'border-[#16A34A] bg-[#16A34A]'
                    : 'border-[#CBD5E1] dark:border-[#2E4061] bg-[#CBD5E1] dark:bg-[#1E2E4A]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-7 w-7 rounded-full bg-white shadow-sm transition-transform duration-200',
                    showDemoData ? 'translate-x-8' : 'translate-x-1',
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Feedback Banner */}
      {lastResult && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#16A34A]/30 dark:border-emerald-500/30 bg-[#16A34A]/10 dark:bg-emerald-500/15 p-4 text-sm text-[#0F1A2C] dark:text-slate-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A] dark:text-emerald-400" />
          <div className="space-y-2">
            <div>
              <p className="font-semibold">{at('demoData.successTitle')}</p>
              <p className="mt-0.5 text-xs text-[#5B6577] dark:text-slate-300">{lastResult}</p>
            </div>
            {lastResetBreakdown && (
              <div className="space-y-1.5 text-xs">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-lg bg-red-100/80 dark:bg-rose-500/20 px-2.5 py-1 font-bold text-[#B91C1C] dark:text-rose-300 tabular-nums">
                    {at('demoData.previewDeleteCount', {
                      count: Object.values(lastResetBreakdown.deleted).reduce((a, b) => a + (Number(b) || 0), 0),
                    })}
                  </span>
                  <span className="rounded-lg bg-amber-100/80 dark:bg-amber-500/20 px-2.5 py-1 font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                    {at('demoData.previewVoidCount', {
                      count: Object.values(lastResetBreakdown.voided).reduce((a, b) => a + (Number(b) || 0), 0),
                    })}
                  </span>
                  <span className="rounded-lg bg-slate-200/80 dark:bg-slate-700/60 px-2.5 py-1 font-bold text-[#0F1A2C] dark:text-slate-200 tabular-nums">
                    {at('demoData.previewArchiveCount', {
                      count: Object.values(lastResetBreakdown.archived).reduce((a, b) => a + (Number(b) || 0), 0),
                    })}
                  </span>
                </div>
                {lastResetBreakdown.archiveReasons.length > 0 && (
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#5B6577] dark:text-slate-300">
                    {lastResetBreakdown.archiveReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MIDDLE SECTION: Live Database Summary Cards (Demo vs Real) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((item) => {
          const demoCount = item.demo ?? 0;
          const realCount =
            item.total !== undefined ? Math.max(0, item.total - demoCount) : null;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-4 shadow-xs"
            >
              <p className="text-xs font-medium text-[#5B6577] dark:text-slate-400">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                {item.total ?? '—'}
              </p>
              {item.total !== undefined && realCount !== null && (
                <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-slate-400 tabular-nums">
                  {at('demoData.demoItemsBadge', { count: demoCount })} ·{' '}
                  <span className="font-semibold text-[#0F1A2C] dark:text-slate-200">
                    {at('demoData.realItemsBadge', { count: realCount })}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* BOTTOM SECTION: Danger Zone — Permanent Demo Data Deletion */}
      <div className="rounded-2xl border border-[#DC2626]/35 dark:border-rose-500/35 bg-red-50/40 dark:bg-rose-950/20 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#B91C1C] dark:text-rose-300">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <h2 className="text-base font-bold">{at('demoData.dangerZoneTitle')}</h2>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#5B6577] dark:text-slate-300 max-w-3xl">
              {at('demoData.dangerZoneDesc')}
            </p>
            {isDemoPurged ? (
              <p className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400">
                {at('demoData.purgedBannerTitle')}
              </p>
            ) : (
              totalDemoRecords === 0 &&
              counts !== null && (
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                  {at('demoData.noDemoRecordsLeft')}
                </p>
              )
            )}
          </div>

          <Button
            type="button"
            disabled={!isSuperAdmin || busyMode !== null || isDemoPurged || totalDemoRecords === 0}
            onClick={() => setShowRemoveModal(true)}
            className="min-h-[44px] shrink-0 bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:bg-[#DC2626]/40"
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            {busyMode === 'remove'
              ? at('demoData.removing')
              : at('demoData.deletePermanentBtn')}
          </Button>
        </div>
      </div>

      {/* Test / Dummy Records Purge Card (is_test = true) */}
      <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <h2 className="text-base font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('demoData.testPurgeTitle')}
            </h2>
            <p className="text-xs leading-relaxed text-[#5B6577] dark:text-slate-300 max-w-2xl">
              {at('demoData.testPurgeDesc')}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-[#0F1A2C] dark:text-slate-200">
              <span className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#131E33] px-2.5 py-1 tabular-nums">
                {adminLang === 'bn' ? 'টেস্ট অর্ডার' : 'Test Orders'}: {testCounts.orders}
              </span>
              <span className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#131E33] px-2.5 py-1 tabular-nums">
                {adminLang === 'bn' ? 'সাপ্লায়ার অর্ডার' : 'Supplier Orders'}:{' '}
                {testCounts.supplierOrders}
              </span>
              <span className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#131E33] px-2.5 py-1 tabular-nums">
                {adminLang === 'bn' ? 'কুরিয়ার সেটেলমেন্ট' : 'Settlements'}:{' '}
                {testCounts.courierSettlements}
              </span>
              <span className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#131E33] px-2.5 py-1 tabular-nums">
                {adminLang === 'bn' ? 'সাপ্লায়ার পেমেন্ট' : 'Supplier Payments'}:{' '}
                {testCounts.supplierPayments}
              </span>
              <span className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#131E33] px-2.5 py-1 tabular-nums">
                {adminLang === 'bn' ? 'টেস্ট খরচ' : 'Test Expenses'}: {testCounts.expenses}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={!isSuperAdmin || busyMode !== null || totalTestRecords === 0}
            onClick={() => setShowPurgeTestModal(true)}
            className="min-h-[44px] shrink-0 border-red-300 dark:border-rose-500/40 text-red-700 dark:text-rose-300 hover:bg-red-600 dark:hover:bg-rose-600 hover:text-white"
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            {busyMode === 'purge_test' ? at('common.deleting') : at('demoData.testPurgeBtn')}
          </Button>
        </div>
      </div>

      {/* Factory Reset Section — Clear All Demo & Test Data for Production Launch */}
      <div className="rounded-2xl border-2 border-[#DC2626]/45 dark:border-rose-500/45 bg-gradient-to-br from-red-50/70 via-white to-red-50/30 dark:from-rose-950/35 dark:via-[#131E33] dark:to-rose-950/20 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-[#B91C1C] dark:text-rose-300">
              <RotateCcw className="h-5 w-5 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold">
                {at('demoData.factoryResetTitle')}
              </h2>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#5B6577] dark:text-slate-300 max-w-3xl">
              {at('demoData.factoryResetDesc')}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {adminLang === 'bn'
                  ? 'সেটিংস, অ্যাডমিন অ্যাকাউন্ট ও নীতিমালা পেজ সুরক্ষিত থাকবে'
                  : 'Admin Accounts, Store Settings & Policy Pages Protected'}
              </span>
              <span className="rounded-lg border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#0E1729] px-2.5 py-1 text-[#0F1A2C] dark:text-slate-200 tabular-nums">
                {adminLang === 'bn' ? 'মোট রেকর্ড:' : 'Total Records:'} {totalFactoryRecords}
              </span>
            </div>
          </div>

          <Button
            type="button"
            disabled={!isSuperAdmin || busyMode !== null}
            onClick={() => {
              setResetTargets(DEFAULT_RESET_TARGETS);
              setResetConfirmText('');
              setShowFactoryResetModal(true);
            }}
            className="min-h-[44px] shrink-0 bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:bg-[#B91C1C]/40"
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            {busyMode === 'factory_reset'
              ? at('demoData.resetting')
              : at('demoData.factoryResetBtn')}
          </Button>
        </div>

        {/* Friendly Non-Code Database Migration Notice when Migration Has Not Been Applied Yet */}
        {factoryResetMissing && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/35 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-200 space-y-2.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-900 dark:text-amber-200">
                    {at('demoData.migrationMissingTitle')}
                  </p>
                  <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    {at('demoData.migrationMissingDesc')}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowFixGuide((prev) => !prev)}
                className="shrink-0 border-amber-400 bg-white dark:bg-[#131E33] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40"
              >
                {showFixGuide ? at('demoData.hideFixBtn') : at('demoData.howToFixBtn')}
              </Button>
            </div>

            {showFixGuide && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-white/80 dark:bg-[#0E1729]/70 p-3.5 text-xs space-y-1.5 text-[#0F1A2C] dark:text-slate-200">
                <p>{at('demoData.howToFixStep1')}</p>
                <p>{at('demoData.howToFixStep2')}</p>
                <p>{at('demoData.howToFixStep3')}</p>
                <p>{at('demoData.howToFixStep4')}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Permanently Deleting Demo Data */}
      <Modal
        isOpen={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
        title={at('demoData.removeConfirmTitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-red-200 dark:border-rose-500/30 bg-red-50 dark:bg-rose-950/30 p-3.5 text-xs leading-relaxed text-red-950 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-rose-400" />
            <p>{at('demoData.removeConfirmDesc')}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] p-3 text-xs">
            {deleteBreakdownItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2">
                <span className="text-[#5B6577] dark:text-slate-400 truncate">{item.label}</span>
                <span className="font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">{item.count}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busyMode !== null}
              onClick={() => setShowRemoveModal(false)}
              className="min-h-[42px]"
            >
              {at('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={busyMode !== null}
              onClick={() => void handlePermanentDeleteDemoData()}
              className="min-h-[42px] bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              {at('demoData.removeConfirmBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Modal for Purging is_test Data */}
      <Modal
        isOpen={showPurgeTestModal}
        onClose={() => setShowPurgeTestModal(false)}
        title={at('demoData.testPurgeTitle')}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              {adminLang === 'bn'
                ? `মোট ${totalTestRecords} টি টেস্ট রেকর্ড (is_test = true) স্থায়ীভাবে মুছে ফেলা হবে। আসল অর্ডার বা হিসাব অক্ষত থাকবে।`
                : `${totalTestRecords} test records (is_test = true) will be permanently deleted. Real orders and financial logs will remain untouched.`}
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busyMode !== null}
              onClick={() => setShowPurgeTestModal(false)}
              className="min-h-[42px]"
            >
              {at('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={busyMode !== null}
              onClick={() => void handlePurgeTestData()}
              className="min-h-[42px] bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              {at('demoData.testPurgeBtn')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Factory Reset Modal — Selective Deletion, Backup Export & Typed Confirmation */}
      <Modal
        isOpen={showFactoryResetModal}
        onClose={() => {
          if (busyMode === null) setShowFactoryResetModal(false);
        }}
        title={at('demoData.factoryResetModalTitle')}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {/* Permanent Warning */}
          <div className="flex items-start gap-3 rounded-xl border border-red-200 dark:border-rose-500/35 bg-red-50 dark:bg-rose-950/35 p-3.5 text-xs leading-relaxed text-red-950 dark:text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-rose-400" />
            <p>{at('demoData.factoryResetWarning')}</p>
          </div>

          {/* Protected Data Guarantee */}
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 p-3 text-xs leading-relaxed text-emerald-950 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
            <p>{at('demoData.protectedNotice')}</p>
          </div>

          {/* Financial Audit Void Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-300/70 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-950/30 p-3 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>{at('demoData.voidNoticeBanner')}</p>
          </div>

          {/* Granular Table Selection Checklist */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
                {at('demoData.selectTablesTitle')}
              </p>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setResetTargets(DEFAULT_RESET_TARGETS)}
                  className="font-semibold text-[#F47125] hover:underline cursor-pointer"
                >
                  {at('demoData.selectAll')}
                </button>
                <span className="text-gray-300 dark:text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() =>
                    setResetTargets({
                      products: false,
                      categories: false,
                      brands: false,
                      suppliers: false,
                      coupons: false,
                      reviews: false,
                      banners: false,
                      orders: false,
                      customers: false,
                      supplier_orders: false,
                      courier_settlements: false,
                      supplier_payments: false,
                      expenses: false,
                    })
                  }
                  className="font-semibold text-[#5B6577] dark:text-slate-400 hover:underline cursor-pointer"
                >
                  {at('demoData.deselectAll')}
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-[#F8FAFC] dark:bg-[#0E1729] divide-y divide-[#E1E4EA]/70 dark:divide-[#23334F]">
              {factoryResetChecklist.map((item) => {
                const checked = resetTargets[item.key];
                const { deleteCount, voidCount, archiveCount } = item.preview;
                return (
                  <label
                    key={item.key}
                    className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between px-3.5 py-2.5 text-xs hover:bg-white dark:hover:bg-[#131E33] transition-colors cursor-pointer"
                  >
                    <span className="flex items-start sm:items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setResetTargets((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 rounded border-gray-300 text-[#DC2626] focus:ring-[#DC2626]"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-[#0F1A2C] dark:text-slate-100">
                          {item.label}
                        </span>
                        <span className="block text-[10px] text-[#5B6577] dark:text-slate-400">
                          {item.mode === 'void'
                            ? at('demoData.actionBadgeVoid')
                            : item.mode === 'mixed_order'
                              ? voidCount > 0
                                ? at('demoData.actionBadgeVoid')
                                : at('demoData.actionBadgeDelete')
                              : item.mode === 'archive_or_delete' && archiveCount > 0
                                ? at('demoData.actionBadgeArchive')
                                : at('demoData.actionBadgeDelete')}
                          {item.subCountLabel ? ` · ${item.subCountLabel}` : ''}
                        </span>
                      </span>
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5 pl-6 sm:pl-0 shrink-0">
                      {deleteCount > 0 && (
                        <span
                          className={cn(
                            'rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums',
                            checked
                              ? 'bg-red-100 text-[#B91C1C] dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-gray-100 text-[#5B6577] dark:bg-[#182640] dark:text-slate-400',
                          )}
                        >
                          {at('demoData.previewDeleteCount', { count: deleteCount })}
                        </span>
                      )}
                      {voidCount > 0 && (
                        <span
                          className={cn(
                            'rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums',
                            checked
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-gray-100 text-[#5B6577] dark:bg-[#182640] dark:text-slate-400',
                          )}
                        >
                          {at('demoData.previewVoidCount', { count: voidCount })}
                        </span>
                      )}
                      {archiveCount > 0 && (
                        <span
                          className={cn(
                            'rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums',
                            checked
                              ? 'bg-slate-200 text-[#0F1A2C] dark:bg-slate-700/70 dark:text-slate-200'
                              : 'bg-gray-100 text-[#5B6577] dark:bg-[#182640] dark:text-slate-400',
                          )}
                        >
                          {at('demoData.previewArchiveCount', { count: archiveCount })}
                        </span>
                      )}
                      {deleteCount === 0 && voidCount === 0 && archiveCount === 0 && (
                        <span className="rounded-md bg-gray-100 dark:bg-[#182640] px-2 py-0.5 text-[11px] font-bold text-[#5B6577] dark:text-slate-400 tabular-nums">
                          0
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Pre-Delete Backup Export */}
          <div className="rounded-xl border border-[#E1E4EA] dark:border-[#23334F] bg-white dark:bg-[#131E33] p-3.5 space-y-2">
            <p className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('demoData.backupBeforeDelete')}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={backupBusy !== null || busyMode !== null}
                onClick={() => void handleDownloadBackup('json')}
                className="min-h-[38px]"
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                {backupBusy === 'json'
                  ? at('demoData.downloadingBackup')
                  : at('demoData.downloadBackupJson')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={backupBusy !== null || busyMode !== null}
                onClick={() => void handleDownloadBackup('csv')}
                className="min-h-[38px]"
                leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              >
                {backupBusy === 'csv'
                  ? at('demoData.downloadingBackup')
                  : at('demoData.downloadBackupCsv')}
              </Button>
            </div>
          </div>

          {/* Typed DELETE Confirmation */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
              {at('demoData.typeDeleteLabel')}
            </label>
            <Input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder={at('demoData.typeDeletePlaceholder')}
              autoComplete="off"
              className="font-mono text-sm font-bold tracking-wider uppercase"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between pt-2 border-t border-[#E1E4EA] dark:border-[#23334F]">
            <span className="text-[11px] font-semibold text-[#5B6577] dark:text-slate-400 tabular-nums">
              {at('demoData.previewDeleteCount', { count: selectedTotals.del })} ·{' '}
              {at('demoData.previewVoidCount', { count: selectedTotals.voided })} ·{' '}
              {at('demoData.previewArchiveCount', { count: selectedTotals.arch })}
            </span>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                disabled={busyMode !== null}
                onClick={() => setShowFactoryResetModal(false)}
                className="min-h-[42px]"
              >
                {at('common.cancel')}
              </Button>
              <Button
                type="button"
                disabled={
                  busyMode !== null ||
                  resetConfirmText.trim() !== 'DELETE' ||
                  !Object.values(resetTargets).some(Boolean)
                }
                onClick={() => void handleConfirmFactoryReset()}
                className="min-h-[42px] bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:bg-[#DC2626]/40"
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                {busyMode === 'factory_reset'
                  ? at('demoData.resetting')
                  : at('demoData.confirmFactoryResetBtn')}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
