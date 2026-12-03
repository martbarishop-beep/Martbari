import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

function computeClampedDropdownPosition(
  triggerEl: HTMLElement | null,
  desiredWidth: number,
  align: 'left' | 'right' = 'right',
): DropdownPosition | null {
  if (!triggerEl || typeof window === 'undefined') return null;
  const rect = triggerEl.getBoundingClientRect();
  const margin = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(desiredWidth, vw - margin * 2);

  let left = align === 'right' ? rect.right - width : rect.left;
  if (left + width > vw - margin) {
    left = vw - width - margin;
  }
  if (left < margin) {
    left = margin;
  }

  const top = Math.min(rect.bottom + 8, vh - 140);
  const maxHeight = Math.max(160, vh - top - margin);

  return { top, left, width, maxHeight };
}

interface UserMenuPosition {
  top: number;
  left: number;
  maxHeight: number;
  placement: 'bottom-end' | 'top-end';
}

function computeUserMenuPosition(
  triggerEl: HTMLElement | null,
  menuEl: HTMLElement | null,
): UserMenuPosition | null {
  if (!triggerEl || typeof window === 'undefined') return null;

  const rect = triggerEl.getBoundingClientRect();
  const margin = 12;
  const gap = 8;
  const vw = window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const width = Math.min(280, Math.max(200, vw - margin * 2));
  const measuredHeight = menuEl?.offsetHeight || 240;
  const maxDvhHeight = Math.max(160, vh - 80);

  // Shift horizontally so menu stays right-aligned to avatar while keeping 12px viewport margin
  let left = rect.right - width;
  if (left + width > vw - margin) {
    left = vw - width - margin;
  }
  if (left < margin) {
    left = margin;
  }

  // Flip vertically if below lacks room and above has more space
  const spaceBelow = Math.max(0, vh - rect.bottom - gap - margin);
  const spaceAbove = Math.max(0, rect.top - gap - margin);
  const openAbove =
    spaceBelow < Math.min(measuredHeight, maxDvhHeight) && spaceAbove > spaceBelow;

  const availableVertical = openAbove ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(140, Math.min(maxDvhHeight, availableVertical));
  const effectiveHeight = Math.min(measuredHeight, maxHeight);

  let top: number;
  if (openAbove) {
    top = Math.max(margin, rect.top - gap - effectiveHeight);
  } else {
    top = Math.min(rect.bottom + gap, Math.max(margin, vh - margin - effectiveHeight));
  }

  return {
    top,
    left,
    maxHeight,
    placement: openAbove ? 'top-end' : 'bottom-end',
  };
}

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
  const [searchPos, setSearchPos] = useState<DropdownPosition | null>(null);

  // Notifications
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const notifButtonRef = useRef<HTMLButtonElement>(null);
  const [notifPos, setNotifPos] = useState<DropdownPosition | null>(null);

  // User menu dropdown
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);
  const userDropdownPortalRef = useRef<HTMLDivElement>(null);
  const [userMenuPos, setUserMenuPos] = useState<UserMenuPosition | null>(null);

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

  const updateDropdownPositions = useCallback(() => {
    if (showNotifications) {
      setNotifPos(computeClampedDropdownPosition(notifButtonRef.current, 288, 'right'));
    }
    if (showSearchDropdown) {
      const target = mobileSearchOpen
        ? mobileSearchInputRef.current
        : searchContainerRef.current;
      const desiredWidth = mobileSearchOpen
        ? window.innerWidth - 24
        : Math.max(searchContainerRef.current?.offsetWidth ?? 320, 300);
      setSearchPos(computeClampedDropdownPosition(target, desiredWidth, 'left'));
    }
  }, [showNotifications, showSearchDropdown, mobileSearchOpen]);

  useEffect(() => {
    updateDropdownPositions();
    if (!showNotifications && !showSearchDropdown) return;

    window.addEventListener('resize', updateDropdownPositions);
    return () => window.removeEventListener('resize', updateDropdownPositions);
  }, [showNotifications, showSearchDropdown, updateDropdownPositions]);

  // Compute portal position (flip + shift + 12px margin) for profile dropdown on open
  useLayoutEffect(() => {
    if (!showUserMenu) {
      setUserMenuPos(null);
      return;
    }

    const recalc = () => {
      setUserMenuPos(
        computeUserMenuPosition(userButtonRef.current, userDropdownPortalRef.current),
      );
    };

    recalc();
    const rafId = window.requestAnimationFrame(recalc);
    return () => window.cancelAnimationFrame(rafId);
  }, [showUserMenu, adminLang, isDark]);

  // Close profile dropdown on page scroll or viewport resize
  useEffect(() => {
    if (!showUserMenu) return;

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && userDropdownPortalRef.current?.contains(target)) {
        return;
      }
      setShowUserMenu(false);
    };

    const handleResize = () => {
      setShowUserMenu(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [showUserMenu]);

  // '/' keyboard shortcut to focus search & Escape to close all menus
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
        setShowNotifications(false);
        setShowUserMenu(false);
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchInputRef.current?.focus(), 20);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === 'Escape') {
        const wasUserMenuOpen = showUserMenu;
        setShowSearchDropdown(false);
        setShowNotifications(false);
        setShowUserMenu(false);
        setMobileSearchOpen(false);
        if (wasUserMenuOpen) {
          userButtonRef.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showUserMenu]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setShowSearchDropdown(false);
      }
      if (notifContainerRef.current && !notifContainerRef.current.contains(target)) {
        setShowNotifications(false);
      }
      const insideTrigger = userMenuRef.current?.contains(target);
      const insidePortal = userDropdownPortalRef.current?.contains(target);
      if (!insideTrigger && !insidePortal) {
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
          client.from('orders').select('*').eq('status', 'pending'),
          client.from('products').select('*').eq('is_active', true),
        ]);

        if (pendingOrders) {
          const validPending = (pendingOrders as Order[]).filter(
            (o) => !o.is_void && !o.is_test,
          );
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

    setShowNotifications(false);
    setShowUserMenu(false);
    setIsSearching(true);
    setShowSearchDropdown(true);

    const timer = setTimeout(async () => {
      if (!supabase) return;
      try {
        const [{ data: orderData }, { data: prodData }] = await Promise.all([
          supabase
            .from('orders')
            .select('*')
            .or(
              `order_number.ilike.%${term}%,phone.ilike.%${term}%,customer_name.ilike.%${term}%`,
            )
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
    const style: React.CSSProperties | undefined = searchPos
      ? {
          position: 'fixed',
          top: `${searchPos.top}px`,
          left: `${searchPos.left}px`,
          width: `${searchPos.width}px`,
          maxHeight: `${Math.min(384, searchPos.maxHeight)}px`,
        }
      : undefined;

    return (
      <div
        style={style}
        className="admin-scrollbar fixed z-50 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl space-y-3 dark:border-[#23334F] dark:bg-[#131E33]"
      >
        {isSearching ? (
          <div className="p-4 text-center text-xs text-[#475569] dark:text-[#B8C5D8]">
            {at('header.searching')}
          </div>
        ) : searchResults.orders.length === 0 && searchResults.products.length === 0 ? (
          <div className="p-4 text-center text-xs text-[#475569] dark:text-[#B8C5D8]">
            {at('header.noSearchMatch', { query: globalSearch })}
          </div>
        ) : (
          <>
            {searchResults.orders.length > 0 && (
              <div>
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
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
                        <p className="truncate text-[11px] text-[#475569] dark:text-[#B8C5D8]">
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
                <span className="block px-2 text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#B8C5D8]">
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
                        <p className="font-mono text-[11px] text-[#475569] dark:text-[#B8C5D8]">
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
    <header className="print:hidden sticky top-0 z-30 flex h-[52px] sm:h-14 w-full items-center justify-between gap-1 sm:gap-3 border-b border-slate-200/85 bg-white/90 px-2 sm:px-4 lg:px-5 backdrop-blur-md dark:border-[#1E2E4A] dark:bg-[#0E1729]/90 transition-colors duration-150">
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
              aria-label={at('header.openSearch')}
              className="min-h-[40px] w-full rounded-xl border border-[#F47125] bg-slate-50 pl-9 pr-9 text-sm text-[#0F1A2C] placeholder:text-[#475569] focus:outline-none dark:bg-[#16233B] dark:text-slate-100 dark:placeholder:text-[#94A3B8]"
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
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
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
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#5B6577] hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#16233B] dark:text-slate-300 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
          >
            <X className="h-5 w-5" />
          </button>
          {renderSearchDropdown()}
        </div>
      ) : (
        <>
          {/* Left: Mobile Hamburger + Page Title + Flexible Desktop/Tablet Search */}
          <div className="flex items-center gap-1 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={at('sidebar.openMenu')}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white md:hidden cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h1 className="min-w-0 truncate text-[13px] sm:text-sm lg:text-base font-bold text-[#0F1A2C] dark:text-slate-100 md:max-w-[165px] lg:max-w-[220px] xl:max-w-none sm:shrink-0">
              {currentSectionTitle}
            </h1>

            {/* Desktop & Tablet Search Box */}
            <div
              ref={searchContainerRef}
              className="relative hidden sm:block flex-1 max-w-md min-w-[140px]"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => {
                  if (globalSearch.trim().length >= 2) {
                    setShowUserMenu(false);
                    setShowNotifications(false);
                    setShowSearchDropdown(true);
                  }
                }}
                placeholder={at('header.searchPlaceholder')}
                aria-label={at('header.openSearch')}
                className="h-[34px] w-full rounded-lg border border-slate-200/90 bg-slate-50 pl-8 pr-9 text-xs text-[#0F1A2C] placeholder:text-[#475569] hover:bg-slate-100/80 focus:border-[#F47125] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F47125]/15 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-100 dark:placeholder:text-[#94A3B8] dark:hover:bg-[#182640] dark:focus:border-[#F47125] dark:focus:bg-[#131E33] transition-colors"
              />
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#475569] dark:text-[#B8C5D8]" />

              {!globalSearch ? (
                <kbd
                  title={at('header.searchShortcut')}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden md:inline-flex h-5 items-center rounded border border-[#CBD5E1] bg-white px-1.5 font-mono text-[10px] font-semibold text-[#475569] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-[#B8C5D8]"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125] rounded"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {renderSearchDropdown()}
            </div>
          </div>

          {/* Right Action Cluster (exact order):
              [Mobile Search] -> [Storefront] -> [EN/বাংলা] -> [Notifications] -> [Profile Avatar] */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Mobile Search Icon Button (< sm) */}
            <button
              type="button"
              onClick={() => {
                setShowUserMenu(false);
                setShowNotifications(false);
                setMobileSearchOpen(true);
                setTimeout(() => mobileSearchInputRef.current?.focus(), 20);
              }}
              aria-label={at('header.openSearch')}
              title={at('header.openSearch')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white sm:hidden cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Compact View Storefront Button (44px icon-only on mobile, compact 34px icon + short label on sm+) */}
            <Link
              to={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={at('header.viewStore')}
              title={at('header.viewStore')}
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-[34px] sm:px-2.5 items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-slate-200/90 bg-slate-50 text-xs font-semibold text-[#17263E] hover:border-[#F47125]/50 hover:bg-slate-100 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-[#F47125]/50 dark:hover:bg-[#182640] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
            >
              <Store className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#F47125] shrink-0" />
              <span className="hidden sm:inline">{at('header.storefrontShort')}</span>
              <ExternalLink className="hidden xl:inline h-3 w-3 opacity-55 shrink-0" />
            </Link>

            {/* Language Toggle (EN / বাংলা) */}
            <div
              role="group"
              aria-label={at('lang.switch')}
              className="inline-flex h-[40px] sm:h-[34px] items-center rounded-xl sm:rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 sm:p-1 dark:border-[#23334F] dark:bg-[#131E33] shrink-0"
            >
              <button
                type="button"
                onClick={() => setAdminLang('en')}
                aria-pressed={adminLang === 'en'}
                className={cn(
                  'h-[32px] sm:h-[26px] rounded-lg sm:rounded-md px-1.5 sm:px-2 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]',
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
                aria-pressed={adminLang === 'bn'}
                className={cn(
                  'h-[32px] sm:h-[26px] rounded-lg sm:rounded-md px-1.5 sm:px-2 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]',
                  adminLang === 'bn'
                    ? 'bg-[#F47125] text-white shadow-xs'
                    : 'text-[#5B6577] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:text-slate-100',
                )}
              >
                বাংলা
              </button>
            </div>

            {/* Notifications Bell */}
            <div ref={notifContainerRef} className="relative">
              <button
                ref={notifButtonRef}
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  setShowSearchDropdown(false);
                  setShowNotifications((prev) => !prev);
                }}
                aria-label={at('header.notifications')}
                aria-expanded={showNotifications}
                aria-haspopup="true"
                title={at('header.notifications')}
                className="relative inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-[34px] sm:w-[34px] items-center justify-center rounded-xl sm:rounded-lg border border-slate-200/90 bg-slate-50 text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
              >
                <Bell className="h-4 w-4" />
                {totalAlerts > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white tabular-nums ring-2 ring-white dark:ring-[#0E1729]">
                    {totalAlerts}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  style={
                    notifPos
                      ? {
                          position: 'fixed',
                          top: `${notifPos.top}px`,
                          left: `${notifPos.left}px`,
                          width: `${notifPos.width}px`,
                          maxHeight: `${notifPos.maxHeight}px`,
                        }
                      : undefined
                  }
                  className="fixed z-50 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl space-y-2 dark:border-[#23334F] dark:bg-[#131E33]"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-[#1E2E4A]">
                    <span className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
                      {at('header.notifications')}
                    </span>
                    <span className="text-[10px] font-semibold text-[#475569] dark:text-[#B8C5D8]">
                      {at('header.actionable', { count: totalAlerts })}
                    </span>
                  </div>

                  {totalAlerts === 0 ? (
                    <div className="flex flex-col items-center gap-1.5 py-4 text-center text-xs text-[#475569] dark:text-[#B8C5D8]">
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

            {/* Profile Avatar Only (>=44px tap target) + Portal Dropdown Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                ref={userButtonRef}
                type="button"
                onClick={() => {
                  setShowNotifications(false);
                  setShowSearchDropdown(false);
                  setShowUserMenu((prev) => !prev);
                }}
                aria-expanded={showUserMenu}
                aria-haspopup="menu"
                aria-controls={showUserMenu ? 'admin-profile-dropdown' : undefined}
                aria-label={`${at('header.account')} — ${displayEmail}`}
                title={displayEmail}
                className="group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
              >
                <span
                  className={cn(
                    'flex h-9 w-9 sm:h-[34px] sm:w-[34px] items-center justify-center rounded-full border border-slate-200/90 bg-[#17263E] text-xs font-bold text-white shadow-xs transition-all dark:border-[#23334F] dark:bg-[#F47125]',
                    showUserMenu
                      ? 'ring-2 ring-[#F47125] ring-offset-2 ring-offset-white dark:ring-offset-[#0E1729]'
                      : 'group-hover:ring-2 group-hover:ring-[#F47125]/50 group-hover:ring-offset-1 group-hover:ring-offset-white dark:group-hover:ring-offset-[#0E1729]',
                  )}
                >
                  {avatarInitial}
                </span>
              </button>

              {showUserMenu &&
                typeof document !== 'undefined' &&
                createPortal(
                  <>
                    {/* Subtle mobile backdrop overlay (< sm) */}
                    <div
                      aria-hidden="true"
                      onClick={() => setShowUserMenu(false)}
                      className="fixed inset-0 z-[75] bg-slate-950/30 backdrop-blur-[1px] sm:hidden"
                    />

                    {/* Auto-positioned profile dropdown card */}
                    <div
                      ref={userDropdownPortalRef}
                      id="admin-profile-dropdown"
                      role="menu"
                      aria-label={at('header.profileMenu')}
                      style={{
                        position: 'fixed',
                        top: userMenuPos ? `${userMenuPos.top}px` : '60px',
                        left: userMenuPos ? `${userMenuPos.left}px` : undefined,
                        right: userMenuPos ? undefined : '12px',
                        width: 'min(280px, calc(100vw - 24px))',
                        maxHeight: userMenuPos
                          ? `${userMenuPos.maxHeight}px`
                          : 'calc(100dvh - 80px)',
                      }}
                      className="admin-scrollbar fixed z-[80] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl space-y-1 dark:border-[#23334F] dark:bg-[#131E33]"
                    >
                      {/* Full Email + Role Badge */}
                      <div className="border-b border-slate-100 px-2.5 py-2.5 dark:border-[#1E2E4A]">
                        <p className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100 break-words [overflow-wrap:anywhere]">
                          {displayEmail}
                        </p>
                        {profile?.full_name && userEmail && profile.full_name !== userEmail && (
                          <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#B8C5D8] break-words [overflow-wrap:anywhere]">
                            {profile.full_name}
                          </p>
                        )}
                        <span className="mt-1.5 inline-flex items-center rounded-md bg-[#F47125]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D95F18] dark:bg-[#F47125]/20 dark:text-[#FF8A47]">
                          {role ?? 'staff'}
                        </span>
                      </div>

                      {/* Theme Toggle Inside Dropdown */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isDark}
                        aria-label={isDark ? at('theme.switchToLight') : at('theme.switchToDark')}
                        onClick={toggleTheme}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[#0F1A2C] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-[#182640] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125]"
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

                      <div className="my-1 border-t border-slate-100 dark:border-[#1E2E4A]" />

                      {/* Sign Out */}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setShowUserMenu(false);
                          await signOut();
                          navigate('/admin/login');
                        }}
                        className="flex min-h-[44px] w-full items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 dark:text-rose-400 dark:hover:bg-rose-500/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{at('nav.signOut')}</span>
                      </button>
                    </div>
                  </>,
                  document.body,
                )}
            </div>
          </div>
        </>
      )}
    </header>
  );
};
