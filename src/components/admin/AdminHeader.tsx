import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import type { Order, PublicProduct } from '../../types';

interface AdminHeaderProps {
  onToggleSidebar: () => void;
}

const ROUTE_TITLE_KEYS: Array<{ prefix: string; key: string; exact?: boolean }> = [
  { prefix: '/admin', key: 'nav.dashboard', exact: true },
  { prefix: '/admin/orders/create', key: 'orderCreate.title' },
  { prefix: '/admin/orders/new', key: 'orderCreate.title' },
  { prefix: '/admin/orders', key: 'nav.orders' },
  { prefix: '/admin/supplier-orders', key: 'nav.supplierOrders' },
  { prefix: '/admin/payments', key: 'nav.payments' },
  { prefix: '/admin/expenses', key: 'nav.expenses' },
  { prefix: '/admin/customers', key: 'nav.customers' },
  { prefix: '/admin/products/new', key: 'productForm.newTitle' },
  { prefix: '/admin/products', key: 'nav.products' },
  { prefix: '/admin/categories', key: 'nav.categories' },
  { prefix: '/admin/brands', key: 'nav.brands' },
  { prefix: '/admin/suppliers', key: 'nav.suppliers' },
  { prefix: '/admin/couriers', key: 'nav.couriers' },
  { prefix: '/admin/inventory', key: 'nav.inventory' },
  { prefix: '/admin/coupons', key: 'nav.coupons' },
  { prefix: '/admin/reviews', key: 'nav.reviews' },
  { prefix: '/admin/banners', key: 'nav.banners' },
  { prefix: '/admin/pages', key: 'nav.pages' },
  { prefix: '/admin/reports', key: 'nav.reports' },
  { prefix: '/admin/settings', key: 'nav.settings' },
  { prefix: '/admin/staff', key: 'nav.staff' },
  { prefix: '/admin/activity', key: 'nav.activity' },
  { prefix: '/admin/backup', key: 'nav.backup' },
  { prefix: '/admin/demo-data', key: 'nav.demoData' },
];

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onToggleSidebar }) => {
  const { user, profile, role, signOut } = useAdminAuth();
  const { adminLang, setAdminLang, at, tAdminField } = useAdminLanguage();
  const { isDark, toggleTheme } = useAdminTheme();
  const navigate = useNavigate();
  const location = useLocation();

  // Search
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchResults, setSearchResults] = useState<{
    orders: Order[];
    products: PublicProduct[];
  }>({ orders: [], products: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  // Notifications
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  // User menu dropdown
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const userEmail = user?.email || '';
  const displayEmail = userEmail || profile?.full_name || 'Admin';
  const avatarInitial = displayEmail.charAt(0).toUpperCase() || 'A';

  const currentSectionTitle = React.useMemo(() => {
    const match = ROUTE_TITLE_KEYS.find((item) =>
      item.exact
        ? location.pathname === item.prefix || location.pathname === `${item.prefix}/`
        : location.pathname.startsWith(item.prefix),
    );
    return match ? at(match.key) : at('nav.dashboard');
  }, [location.pathname, at]);

  // '/' keyboard shortcut to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchInputRef.current?.focus(), 20);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === 'Escape') {
        setShowSearchDropdown(false);
        setShowNotifications(false);
        setShowUserMenu(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSearchDropdown(false);
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Fetch pending orders and low stock count
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    async function loadAlertCounts() {
      try {
        const [{ data: pendingOrders }, { data: prods }] = await Promise.all([
          client
            .from('orders')
            .select('*')
            .eq('status', 'pending'),
          client
            .from('products')
            .select('*')
            .eq('is_active', true),
        ]);

        if (pendingOrders) {
          const validPending = (pendingOrders as Order[]).filter((o) => !o.is_void && !o.is_test);
          setPendingOrdersCount(validPending.length);
        }

        if (prods) {
          const low = (prods as PublicProduct[]).filter(
            (p) => !p.is_archived && p.track_stock && p.stock <= p.low_stock_threshold,
          ).length;
          setLowStockCount(low);
        }
      } catch {
        // Ignore
      }
    }
    void loadAlertCounts();
  }, [location.pathname]);

  // Global search debounced lookup
  useEffect(() => {
    const term = globalSearch.trim();
    if (term.length < 2) {
      setSearchResults({ orders: [], products: [] });
      setIsSearching(false);
      setShowSearchDropdown(false);
      return;
    }

    setIsSearching(true);
    setShowSearchDropdown(true);

    const timer = setTimeout(async () => {
      if (!supabase) return;
      try {
        const [{ data: orderData }, { data: prodData }] = await Promise.all([
          supabase
            .from('orders')
            .select('*')
            .or(`order_number.ilike.%${term}%,phone.ilike.%${term}%,customer_name.ilike.%${term}%`)
            .limit(4),
          supabase
            .from('products')
            .select('*')
            .or(`name_en.ilike.%${term}%,name_bn.ilike.%${term}%,sku.ilike.%${term}%`)
            .limit(4),
        ]);

        setSearchResults({
          orders: ((orderData ?? []) as Order[]).filter((o) => !o.is_void),
          products: ((prodData ?? []) as PublicProduct[]).filter((p) => !p.is_archived),
        });
      } catch {
        setSearchResults({ orders: [], products: [] });
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [globalSearch]);

  const totalAlerts = pendingOrdersCount + lowStockCount;
  const storefrontUrl = adminLang === 'bn' ? '/bn' : '/en';

  const renderSearchDropdown = () => {
    if (!showSearchDropdown) return null;
    return (
      <div className="admin-scrollbar absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl space-y-3 dark:border-[#23334F] dark:bg-[#131E33]">
        {isSearching ? (
          <div className="p-4 text-center text-xs text-[#5B6577] dark:text-slate-400">
            {at('header.searching')}
          </div>
        ) : searchResults.orders.length === 0 && searchResults.products.length === 0 ? (
          <div className="p-4 text-center text-xs text-[#5B6577] dark:text-slate-400">
            {at('header.noSearchMatch', { query: globalSearch })}
          </div>
        ) : (
          <>
            {searchResults.orders.length > 0 && (
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
                  {at('nav.orders')}
                </span>
                <div className="divide-y divide-slate-100 dark:divide-[#1E2E4A]">
                  {searchResults.orders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setShowSearchDropdown(false);
                        setMobileSearchOpen(false);
                        setGlobalSearch('');
                        navigate(`/admin/orders/${ord.id}`);
                      }}
                      className="flex w-full items-center justify-between p-2 text-left hover:bg-slate-50 dark:hover:bg-[#182640] rounded-lg cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-mono text-xs font-bold text-[#F47125]">
                          {ord.order_number}
                        </p>
                        <p className="truncate text-[11px] text-[#5B6577] dark:text-slate-400">
                          {ord.customer_name} • {ord.phone}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                        ৳{ord.total}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.products.length > 0 && (
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-[#5B6577] dark:text-slate-400">
                  {at('nav.products')}
                </span>
                <div className="divide-y divide-slate-100 dark:divide-[#1E2E4A]">
                  {searchResults.products.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setShowSearchDropdown(false);
                        setMobileSearchOpen(false);
                        setGlobalSearch('');
                        navigate(`/admin/products/${prod.id}`);
                      }}
                      className="flex w-full items-center justify-between p-2 text-left hover:bg-slate-50 dark:hover:bg-[#182640] rounded-lg cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="truncate text-xs font-semibold text-[#0F1A2C] dark:text-slate-100">
                          {tAdminField(prod, 'name')}
                        </p>
                        <p className="font-mono text-[11px] text-[#5B6577] dark:text-slate-400">
                          SKU: {prod.sku} • Stock: {prod.stock}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#F47125] tabular-nums">
                        ৳{prod.price}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <header className="print:hidden sticky top-0 z-30 flex h-14 sm:h-16 w-full items-center justify-between gap-2 sm:gap-3 border-b border-slate-200/85 bg-white/95 px-3 sm:px-5 backdrop-blur-md dark:border-[#1E2E4A] dark:bg-[#0E1729]/95 transition-colors duration-150">
      {/* Expanded Mobile Search Overlay (< sm) */}
      {mobileSearchOpen ? (
        <div ref={searchContainerRef} className="relative flex w-full items-center gap-2 sm:hidden">
          <div className="relative flex-1">
            <input
              ref={mobileSearchInputRef}
              type="search"
              autoFocus
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onFocus={() => {
                if (globalSearch.trim().length >= 2) setShowSearchDropdown(true);
              }}
              placeholder={at('header.searchPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-[#F47125] bg-slate-50 pl-9 pr-9 text-sm text-[#0F1A2C] placeholder:text-[#5B6577] focus:outline-none dark:bg-[#16233B] dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#F47125]" />
            {globalSearch && (
              <button
                type="button"
                onClick={() => {
                  setGlobalSearch('');
                  setShowSearchDropdown(false);
                }}
                aria-label={at('common.clear')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen(false);
              setShowSearchDropdown(false);
            }}
            aria-label={at('header.closeSearch')}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#5B6577] hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#16233B] dark:text-slate-300 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          {renderSearchDropdown()}
        </div>
      ) : (
        <>
          {/* Left: Mobile Hamburger + Page Title + Flexible Desktop/Tablet Search */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={at('sidebar.openMenu')}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white md:hidden cursor-pointer transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="truncate text-sm sm:text-base font-bold text-[#0F1A2C] dark:text-slate-100 md:max-w-[180px] lg:max-w-[220px] xl:max-w-none shrink-0">
              {currentSectionTitle}
            </h1>

            {/* Desktop & Tablet Search Box */}
            <div
              ref={searchContainerRef}
              className="relative hidden sm:block flex-1 max-w-md min-w-[160px]"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => {
                  if (globalSearch.trim().length >= 2) setShowSearchDropdown(true);
                }}
                placeholder={at('header.searchPlaceholder')}
                className="h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50 pl-9 pr-11 text-xs text-[#0F1A2C] placeholder:text-[#5B6577] hover:bg-slate-100/80 focus:border-[#F47125] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F47125]/15 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-100 dark:placeholder:text-slate-400 dark:hover:bg-[#182640] dark:focus:border-[#F47125] dark:focus:bg-[#131E33] transition-colors"
              />
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5B6577] dark:text-slate-400" />

              {!globalSearch ? (
                <kbd
                  title={at('header.searchShortcut')}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:inline-flex h-5 items-center rounded border border-slate-200 bg-white px-1.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-[#23334F] dark:bg-[#0E1729] dark:text-slate-400"
                >
                  /
                </kbd>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch('');
                    setShowSearchDropdown(false);
                  }}
                  aria-label={at('common.clear')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {renderSearchDropdown()}
            </div>
          </div>

          {/* Right Action Cluster (exact order):
              [Mobile Search Icon] -> [View Storefront] -> [EN/বাংলা] -> [Dark Mode] -> [Notifications] -> [Profile] */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile Search Icon Button (< sm) */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(true);
                setTimeout(() => mobileSearchInputRef.current?.focus(), 20);
              }}
              aria-label={at('header.openSearch')}
              title={at('header.openSearch')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white sm:hidden cursor-pointer transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* View Storefront Button (icon-only on mobile/tablet, full label on lg+) */}
            <Link
              to={storefrontUrl}
              target="_blank"
              aria-label={at('header.viewStore')}
              title={at('header.viewStore')}
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] lg:w-auto items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 lg:px-3 text-xs font-semibold text-[#17263E] hover:border-[#F47125]/50 hover:bg-slate-100 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-[#F47125]/50 dark:hover:bg-[#182640] transition-colors whitespace-nowrap shrink-0"
            >
              <Store className="h-4 w-4 text-[#F47125] shrink-0" />
              <span className="hidden lg:inline">{at('header.viewStore')}</span>
              <ExternalLink className="hidden lg:inline h-3 w-3 opacity-60 shrink-0" />
            </Link>

            {/* Language Toggle (EN / বাংলা) */}
            <div
              role="group"
              aria-label={at('lang.switch')}
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-[#23334F] dark:bg-[#131E33]"
            >
              <button
                type="button"
                onClick={() => setAdminLang('en')}
                className={cn(
                  'min-h-[34px] sm:min-h-[28px] rounded-lg px-2 sm:px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  adminLang === 'en'
                    ? 'bg-[#17263E] text-white shadow-xs dark:bg-[#F47125] dark:text-white'
                    : 'text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-100',
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setAdminLang('bn')}
                className={cn(
                  'min-h-[34px] sm:min-h-[28px] rounded-lg px-2 sm:px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  adminLang === 'bn'
                    ? 'bg-[#F47125] text-white shadow-xs'
                    : 'text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-100',
                )}
              >
                বাংলা
              </button>
            </div>

            {/* Dark Mode Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? at('theme.switchToLight') : at('theme.switchToDark')}
              title={isDark ? at('theme.switchToLight') : at('theme.switchToDark')}
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-amber-400 dark:hover:bg-[#182640] dark:hover:text-amber-300 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Bell */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                aria-label={at('header.notifications')}
                title={at('header.notifications')}
                className="relative inline-flex min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <Bell className="h-4 w-4" />
                {totalAlerts > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white dark:ring-[#0E1729]">
                    {totalAlerts}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl space-y-2 dark:border-[#23334F] dark:bg-[#131E33]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-[#1E2E4A]">
                    <span className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
                      {at('header.notifications')}
                    </span>
                    <span className="text-[10px] font-semibold text-[#5B6577] dark:text-slate-400">
                      {at('header.actionable', { count: totalAlerts })}
                    </span>
                  </div>

                  {totalAlerts === 0 ? (
                    <div className="flex flex-col items-center gap-1.5 py-4 text-center text-xs text-[#5B6577] dark:text-slate-400">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      <span>{at('header.noAlerts')}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Link
                        to="/admin/orders?status=pending"
                        onClick={() => setShowNotifications(false)}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#182640] text-xs transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <ShoppingBag className="h-4 w-4 text-[#F47125]" />
                          <span className="font-semibold text-[#0F1A2C] dark:text-slate-100">
                            {at('header.pendingOrders')}
                          </span>
                        </div>
                        <span className="rounded-full bg-[#F47125]/12 px-2 py-0.5 font-bold text-[#F47125] tabular-nums">
                          {pendingOrdersCount}
                        </span>
                      </Link>

                      <Link
                        to="/admin/inventory"
                        onClick={() => setShowNotifications(false)}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#182640] text-xs transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
                          <span className="font-semibold text-[#0F1A2C] dark:text-slate-100">
                            {at('header.lowStockItems')}
                          </span>
                        </div>
                        <span className="rounded-full bg-[#DC2626]/12 px-2 py-0.5 font-bold text-[#DC2626] dark:text-rose-400 tabular-nums">
                          {lowStockCount}
                        </span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Avatar + Truncated Email + Dropdown Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowUserMenu((prev) => !prev)}
                aria-expanded={showUserMenu}
                aria-label={at('header.account')}
                className="flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50 p-1.5 lg:pr-3 hover:bg-slate-100 dark:border-[#23334F] dark:bg-[#131E33] dark:hover:bg-[#182640] transition-colors cursor-pointer shrink-0"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#17263E] text-xs font-bold text-white dark:bg-[#F47125]">
                  {avatarInitial}
                </div>
                <span className="hidden lg:inline-block max-w-[160px] xl:max-w-[200px] truncate text-xs font-semibold text-[#0F1A2C] dark:text-slate-200">
                  {displayEmail}
                </span>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl space-y-1 dark:border-[#23334F] dark:bg-[#131E33]">
                  {/* Email + Role Badge */}
                  <div className="border-b border-slate-100 px-2.5 py-2.5 dark:border-[#1E2E4A]">
                    <p
                      className="truncate text-xs font-bold text-[#0F1A2C] dark:text-slate-100"
                      title={displayEmail}
                    >
                      {displayEmail}
                    </p>
                    {profile?.full_name && userEmail && profile.full_name !== userEmail && (
                      <p className="truncate text-[11px] text-[#5B6577] dark:text-slate-400 mt-0.5">
                        {profile.full_name}
                      </p>
                    )}
                    <span className="mt-1.5 inline-flex items-center rounded-md bg-[#F47125]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D95F18] dark:bg-[#F47125]/20 dark:text-[#FF8A47]">
                      {role ?? 'staff'}
                    </span>
                  </div>

                  {/* Dark Mode Toggle Inside Dropdown */}
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex min-h-[40px] w-full items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F1A2C] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#182640] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      {isDark ? (
                        <Sun className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Moon className="h-4 w-4 text-[#5B6577]" />
                      )}
                      <span>{isDark ? at('theme.lightMode') : at('theme.darkMode')}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                        isDark ? 'bg-[#F47125]' : 'bg-slate-300 dark:bg-slate-700',
                      )}
                    >
                      <span
                        className={cn(
                          'inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform',
                          isDark ? 'translate-x-4.5' : 'translate-x-1',
                        )}
                      />
                    </span>
                  </button>

                  {/* View Storefront Link */}
                  <Link
                    to={storefrontUrl}
                    target="_blank"
                    onClick={() => setShowUserMenu(false)}
                    className="flex min-h-[40px] items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F1A2C] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#182640] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-[#F47125]" />
                      <span>{at('header.viewStore')}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-55" />
                  </Link>

                  <div className="my-1 border-t border-slate-100 dark:border-[#1E2E4A]" />

                  {/* Sign Out */}
                  <button
                    type="button"
                    onClick={async () => {
                      setShowUserMenu(false);
                      await signOut();
                      navigate('/admin/login');
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 dark:text-rose-400 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{at('nav.signOut')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
};
