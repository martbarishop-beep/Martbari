import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  BarChart3,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Database,
  FileText,
  FolderTree,
  History,
  Image,
  LayoutDashboard,
  Megaphone,
  Navigation,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Tag,
  Truck,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { acquireBodyScrollLock } from '../../lib/scrollLock';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { AdminBrandLogo } from './AdminBrandLogo';

interface AdminSidebarProps {
  isOpen: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onClose: () => void;
}

interface SidebarItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  show: boolean;
  badge?: number;
}

interface SidebarGroup {
  key: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: SidebarItem[];
}

const SIDEBAR_GROUPS_STORAGE_KEY = 'martbari_admin_sidebar_groups';

const DEFAULT_OPEN_GROUPS: Record<string, boolean> = {
  sales: false,
  catalog: false,
  procurement: false,
  marketing: false,
};

function loadSavedOpenGroups(): Record<string, boolean> {
  if (typeof window === 'undefined') return DEFAULT_OPEN_GROUPS;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_GROUPS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPEN_GROUPS;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_OPEN_GROUPS,
        ...(parsed as Record<string, boolean>),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_OPEN_GROUPS;
}

function isRouteMatch(pathname: string, to: string, exact = false): boolean {
  if (exact) {
    return pathname === to || pathname === `${to}/`;
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isOpen,
  isCollapsed = false,
  onToggleCollapse,
  onClose,
}) => {
  const { role, canAccess } = useAdminAuth();
  const { at } = useAdminLanguage();
  const location = useLocation();

  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(loadSavedOpenGroups);
  const [scrollShadows, setScrollShadows] = useState({ top: false, bottom: false });
  const [flyout, setFlyout] = useState<{
    key: string;
    title: string;
    groups: SidebarGroup[];
    top: number;
  } | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const compact = isCollapsed && !isOpen;

  // Fetch pending orders badge count
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const fetchPending = async () => {
      try {
        const { count } = await client
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending');
        if (active && typeof count === 'number') {
          setPendingOrdersCount(count);
        }
      } catch {
        // Ignore
      }
    };
    void fetchPending();
    return () => {
      active = false;
    };
  }, []);

  // Lock body scrolling while mobile drawer is open
  useEffect(() => {
    if (!isOpen) return;
    return acquireBodyScrollLock();
  }, [isOpen]);

  const dashboardItem = useMemo<SidebarItem>(
    () => ({
      label: at('nav.dashboard'),
      to: '/admin',
      icon: LayoutDashboard,
      exact: true,
      show: true,
    }),
    [at],
  );

  const mainGroups = useMemo<SidebarGroup[]>(
    () => [
      {
        key: 'sales',
        title: at('sidebar.group.sales'),
        icon: ShoppingBag,
        items: [
          {
            label: at('nav.orders'),
            to: '/admin/orders',
            icon: ShoppingBag,
            show: true,
            badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
          },
          { label: at('nav.customers'), to: '/admin/customers', icon: Users, show: true },
          { label: at('nav.reviews'), to: '/admin/reviews', icon: ShieldCheck, show: canAccess('catalog') },
          { label: at('nav.coupons'), to: '/admin/coupons', icon: Tag, show: canAccess('catalog') },
        ],
      },
      {
        key: 'catalog',
        title: at('sidebar.group.catalog'),
        icon: Package,
        items: [
          { label: at('nav.products'), to: '/admin/products', icon: Package, show: canAccess('catalog') },
          { label: at('nav.inventory'), to: '/admin/inventory', icon: Archive, show: canAccess('catalog') },
        ],
      },
      {
        key: 'procurement',
        title: at('sidebar.group.procurement'),
        icon: Wallet,
        items: [
          { label: at('nav.supplierOrders'), to: '/admin/supplier-orders', icon: Truck, show: true },
          { label: at('nav.payments'), to: '/admin/payments', icon: CreditCard, show: canAccess('reports') },
          { label: at('nav.expenses'), to: '/admin/expenses', icon: Receipt, show: canAccess('reports') },
          { label: at('nav.reports'), to: '/admin/reports', icon: BarChart3, show: canAccess('reports') },
        ],
      },
      {
        key: 'marketing',
        title: at('sidebar.group.marketing'),
        icon: Megaphone,
        items: [
          { label: at('nav.banners'), to: '/admin/banners', icon: Image, show: canAccess('catalog') },
          { label: at('nav.pages'), to: '/admin/pages', icon: FileText, show: canAccess('catalog') },
        ],
      },
    ],
    [at, canAccess, pendingOrdersCount],
  );

  const settingsGroups = useMemo<SidebarGroup[]>(
    () => [
      {
        key: 'storeConfig',
        title: at('sidebar.group.storeConfig'),
        icon: Sliders,
        items: [{ label: at('nav.settings'), to: '/admin/settings', icon: Settings, show: canAccess('settings') }],
      },
      {
        key: 'productSetup',
        title: at('sidebar.group.productSetup'),
        icon: FolderTree,
        items: [
          { label: at('nav.categories'), to: '/admin/categories', icon: FolderTree, show: canAccess('catalog') },
          { label: at('nav.brands'), to: '/admin/brands', icon: Tag, show: canAccess('catalog') },
        ],
      },
      {
        key: 'supplierDelivery',
        title: at('sidebar.group.supplierDelivery'),
        icon: Truck,
        items: [
          { label: at('nav.suppliers'), to: '/admin/suppliers', icon: Truck, show: canAccess('catalog') },
          { label: at('nav.couriers'), to: '/admin/couriers', icon: Navigation, show: canAccess('catalog') },
        ],
      },
      {
        key: 'adminSecurity',
        title: at('sidebar.group.adminSecurity'),
        icon: ShieldCheck,
        items: [
          { label: at('nav.staff'), to: '/admin/staff', icon: Users, show: canAccess('staff') },
          { label: at('nav.activity'), to: '/admin/activity', icon: History, show: role === 'admin' || role === 'manager' },
        ],
      },
      {
        key: 'dataTools',
        title: at('sidebar.group.dataTools'),
        icon: Wrench,
        items: [
          { label: at('nav.backup'), to: '/admin/backup', icon: Database, show: role === 'admin' || role === 'manager' },
          { label: at('nav.demoData'), to: '/admin/demo-data', icon: Image, show: role === 'admin' || role === 'manager' },
        ],
      },
    ],
    [at, canAccess, role],
  );

  const visibleMainGroups = useMemo(
    () =>
      mainGroups
        .map((group) => ({ ...group, items: group.items.filter((i) => i.show) }))
        .filter((group) => group.items.length > 0),
    [mainGroups],
  );

  const visibleSettingsGroups = useMemo(
    () =>
      settingsGroups
        .map((group) => ({ ...group, items: group.items.filter((i) => i.show) }))
        .filter((group) => group.items.length > 0),
    [settingsGroups],
  );

  const isSettingsRouteActive = useMemo(
    () =>
      visibleSettingsGroups.some((group) =>
        group.items.some((item) => isRouteMatch(location.pathname, item.to, item.exact)),
      ),
    [visibleSettingsGroups, location.pathname],
  );

  const [inSettingsView, setInSettingsView] = useState<boolean>(isSettingsRouteActive);

  // Sync drill-down view & active accordion group automatically when route changes
  useEffect(() => {
    setInSettingsView(isSettingsRouteActive);
    setFlyout(null);

    if (!isSettingsRouteActive) {
      const activeGroup = visibleMainGroups.find((group) =>
        group.items.some((item) => isRouteMatch(location.pathname, item.to, item.exact)),
      );
      if (activeGroup) {
        setOpenGroups((prev) => {
          if (prev[activeGroup.key]) return prev;
          const next = { ...prev, [activeGroup.key]: true };
          try {
            window.localStorage.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      }
    }
  }, [location.pathname, isSettingsRouteActive, visibleMainGroups]);

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(SIDEBAR_GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Scroll shadow calculation for middle scrollable area
  const updateScrollShadows = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const hasTop = el.scrollTop > 4;
    const hasBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    setScrollShadows((prev) =>
      prev.top === hasTop && prev.bottom === hasBottom ? prev : { top: hasTop, bottom: hasBottom },
    );
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    updateScrollShadows();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollShadows);
      observer.observe(el);
    }
    window.addEventListener('resize', updateScrollShadows, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScrollShadows);
    };
  }, [updateScrollShadows, inSettingsView, openGroups, compact, isOpen]);

  // Auto-scroll active item into view inside the middle nav
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      try {
        const activeNode = el.querySelector('[aria-current="page"]') as HTMLElement | null;
        if (activeNode) {
          activeNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      } catch {
        // Ignore scroll errors
      }
      updateScrollShadows();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [location.pathname, inSettingsView, compact, isOpen, updateScrollShadows]);

  // Clear tooltip & flyouts when exiting compact mode
  useEffect(() => {
    if (!compact) {
      setTooltip(null);
      setFlyout(null);
    }
  }, [compact]);

  // Close flyouts & mobile drawer on Escape or outside click
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (flyout) setFlyout(null);
        if (isOpen) onClose();
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (flyout && flyoutRef.current && !flyoutRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement | null;
        if (!target?.closest('[data-sidebar-flyout-trigger="true"]')) {
          setFlyout(null);
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [flyout, isOpen, onClose]);

  const showFloatingTooltip = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>, label: string) => {
    if (!compact || flyout) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideFloatingTooltip = () => {
    setTooltip(null);
  };

  const openCompactFlyout = (
    e: React.MouseEvent<HTMLElement>,
    key: string,
    title: string,
    groups: SidebarGroup[],
  ) => {
    setTooltip(null);
    if (flyout?.key === key) {
      setFlyout(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const maxTop = typeof window !== 'undefined' ? Math.max(12, window.innerHeight - 360) : rect.top;
    setFlyout({
      key,
      title,
      groups,
      top: Math.min(Math.max(12, rect.top), maxTop),
    });
  };

  const renderNavLink = (item: SidebarItem, compactIconOnly = false) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.exact}
        onClick={() => {
          setFlyout(null);
          onClose();
        }}
        onMouseEnter={(e) => (compactIconOnly ? showFloatingTooltip(e, item.label) : undefined)}
        onMouseLeave={compactIconOnly ? hideFloatingTooltip : undefined}
        onFocus={(e) => (compactIconOnly ? showFloatingTooltip(e, item.label) : undefined)}
        onBlur={compactIconOnly ? hideFloatingTooltip : undefined}
        aria-label={compactIconOnly ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'group relative flex min-h-[44px] md:min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none',
            compactIconOnly && 'md:justify-center md:px-0',
            isActive
              ? 'bg-[#F47125]/10 text-[#C2410C] font-semibold dark:bg-[#F47125]/15 dark:text-[#FF8A47] before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#F47125]'
              : 'text-[#475569] hover:bg-slate-100/90 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white',
          )
        }
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {!compactIconOnly && <span className="truncate flex-1">{item.label}</span>}
        {typeof item.badge === 'number' && !compactIconOnly && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F47125] px-1.5 text-[10px] font-bold text-white tabular-nums">
            {item.badge}
          </span>
        )}
        {typeof item.badge === 'number' && compactIconOnly && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F47125] ring-2 ring-white dark:ring-[#0E1729]" />
        )}
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="print:hidden fixed inset-0 z-40 bg-[#0F1A2C]/55 dark:bg-black/65 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Fixed Full-Height Sidebar (3 sections: Top Header, Independent Scrollable Middle, Bottom Settings) */}
      <aside
        aria-label="Admin navigation"
        className={cn(
          'print:hidden fixed inset-y-0 left-0 z-50 flex h-[100dvh] flex-col border-r border-slate-200/85 bg-white text-[#0F1A2C] dark:border-[#1E2E4A] dark:bg-[#0E1729] dark:text-slate-100 transition-[width,transform,background-color,border-color] duration-200 ease-out shrink-0',
          compact ? 'w-72 max-w-[85vw] md:w-[76px]' : 'w-72 max-w-[85vw] md:w-64',
          isOpen ? 'translate-x-0 shadow-2xl md:shadow-none' : '-translate-x-full md:translate-x-0',
        )}
      >
        {/* 1. TOP SECTION (flex-none): Logo + Collapse/Expand toggle (desktop) or Close X (mobile) */}
        <div
          className={cn(
            'flex-none border-b border-slate-200/80 dark:border-[#1E2E4A]',
            compact ? 'flex flex-col items-center gap-2 py-3 px-2' : 'flex h-14 sm:h-16 items-center justify-between px-3.5',
          )}
        >
          <Link
            to="/admin"
            onClick={() => {
              setInSettingsView(false);
              onClose();
            }}
            className="flex items-center min-w-0 rounded-lg focus-visible:outline-none"
            title="MartBari Admin"
          >
            <AdminBrandLogo
              tone="auto"
              collapsed={compact}
              badge={at('sidebar.adminBadge')}
              iconSizeClassName={compact ? 'h-8 w-8' : 'h-8 w-8 sm:h-9 sm:w-9'}
            />
          </Link>

          <div className="flex items-center gap-1">
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                onMouseEnter={(e) =>
                  showFloatingTooltip(e, compact ? at('sidebar.expand') : at('sidebar.collapse'))
                }
                onMouseLeave={hideFloatingTooltip}
                onFocus={(e) =>
                  showFloatingTooltip(e, compact ? at('sidebar.expand') : at('sidebar.collapse'))
                }
                onBlur={hideFloatingTooltip}
                aria-label={compact ? at('sidebar.expand') : at('sidebar.collapse')}
                title={compact ? at('sidebar.expand') : at('sidebar.collapse')}
                className={cn(
                  'hidden md:inline-flex items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50/90 text-[#5B6577] hover:border-[#F47125]/40 hover:bg-slate-100 hover:text-[#0F1A2C] dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-300 dark:hover:bg-[#182640] dark:hover:text-white transition-colors cursor-pointer',
                  compact ? 'h-8 w-10' : 'h-8 w-8',
                )}
              >
                {compact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={at('sidebar.closeMenu')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white md:hidden cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 2. MIDDLE SECTION (flex-1 min-h-0): Independent scroll + shadow indicators */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          {/* Top Scroll Shadow */}
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-gradient-to-b from-slate-900/[0.06] dark:from-black/35 to-transparent transition-opacity duration-150',
              scrollShadows.top ? 'opacity-100' : 'opacity-0',
            )}
          />

          <nav
            ref={scrollContainerRef}
            onScroll={updateScrollShadows}
            className={cn(
              'admin-scrollbar flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain',
              compact ? 'px-2.5 py-3 space-y-2' : 'px-3 py-3',
            )}
          >
            {compact ? (
              /* Compact Desktop Icon-Rail Navigation with Clickable Flyouts */
              <div className="space-y-1.5">
                {renderNavLink(dashboardItem, true)}

                <div className="my-2 border-t border-slate-200/75 dark:border-[#1E2E4A]" />

                {visibleMainGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const hasActive = group.items.some((item) =>
                    isRouteMatch(location.pathname, item.to, item.exact),
                  );
                  const isFlyoutOpen = flyout?.key === group.key;
                  const pendingBadge = group.items.find((i) => typeof i.badge === 'number')?.badge;

                  return (
                    <button
                      key={group.key}
                      type="button"
                      data-sidebar-flyout-trigger="true"
                      onClick={(e) => openCompactFlyout(e, group.key, group.title, [group])}
                      onMouseEnter={(e) => showFloatingTooltip(e, group.title)}
                      onMouseLeave={hideFloatingTooltip}
                      onFocus={(e) => showFloatingTooltip(e, group.title)}
                      onBlur={hideFloatingTooltip}
                      aria-label={group.title}
                      aria-expanded={isFlyoutOpen}
                      className={cn(
                        'relative flex min-h-[42px] w-full items-center justify-center rounded-xl transition-colors cursor-pointer',
                        hasActive || isFlyoutOpen
                          ? 'bg-[#F47125]/12 text-[#C2410C] dark:bg-[#F47125]/18 dark:text-[#FF8A47]'
                          : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white',
                      )}
                    >
                      <GroupIcon className="h-[18px] w-[18px]" />
                      {typeof pendingBadge === 'number' && pendingBadge > 0 && (
                        <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-[#F47125] ring-2 ring-white dark:ring-[#0E1729]" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : inSettingsView ? (
              /* Drill-Down Settings View */
              <div key="settings-view" className="animate-sidebar-view space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-[#1E2E4A]">
                  <button
                    type="button"
                    onClick={() => setInSettingsView(false)}
                    className="inline-flex min-h-[40px] md:min-h-[34px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#17263E] hover:bg-slate-100 hover:text-[#F47125] dark:text-slate-200 dark:hover:bg-[#16233B] dark:hover:text-[#FF8A47] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                    <span>{at('sidebar.backToMain')}</span>
                  </button>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#F47125] px-1">
                    {at('sidebar.settings')}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {visibleSettingsGroups.map((group, idx) => {
                    const GroupIcon = group.icon;
                    return (
                      <div
                        key={group.key}
                        className={cn(
                          idx > 0 && 'border-t border-slate-200/70 dark:border-[#1E2E4A] pt-3',
                        )}
                      >
                        <div className="flex items-center gap-1.5 px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <GroupIcon className="h-3.5 w-3.5 shrink-0 text-[#F47125]/85" />
                          <span className="truncate">{group.title}</span>
                        </div>
                        <div className="space-y-0.5">
                          {group.items.map((item) => renderNavLink(item, false))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Main Menu View: Top-Level Dashboard + Accordion Groups */
              <div key="main-view" className="animate-sidebar-view space-y-2.5">
                <div>{renderNavLink(dashboardItem, false)}</div>

                <div className="border-t border-slate-200/75 dark:border-[#1E2E4A] pt-2.5 space-y-2">
                  {visibleMainGroups.map((group) => {
                    const GroupIcon = group.icon;
                    const hasActive = group.items.some((item) =>
                      isRouteMatch(location.pathname, item.to, item.exact),
                    );
                    const isGroupOpen = Boolean(openGroups[group.key]);

                    return (
                      <div
                        key={group.key}
                        className="rounded-xl border border-transparent"
                      >
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.key)}
                          aria-expanded={isGroupOpen}
                          className={cn(
                            'flex min-h-[40px] md:min-h-[34px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer',
                            hasActive
                              ? 'text-[#C2410C] dark:text-[#FF8A47]'
                              : 'text-slate-500 hover:bg-slate-100/70 hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:bg-[#16233B]/70 dark:hover:text-slate-200',
                          )}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <GroupIcon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                            <span className="truncate">{group.title}</span>
                          </span>
                          <ChevronDown
                            className={cn(
                              'h-3.5 w-3.5 shrink-0 transition-transform duration-150',
                              isGroupOpen ? 'rotate-180' : 'rotate-0',
                            )}
                          />
                        </button>

                        {isGroupOpen && (
                          <div className="mt-1 space-y-0.5 pl-1">
                            {group.items.map((item) => renderNavLink(item, false))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>

          {/* Bottom Scroll Shadow */}
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-gradient-to-t from-slate-900/[0.06] dark:from-black/35 to-transparent transition-opacity duration-150',
              scrollShadows.bottom ? 'opacity-100' : 'opacity-0',
            )}
          />
        </div>

        {/* 3. BOTTOM SECTION (flex-none): ONLY the Settings Trigger Button */}
        {visibleSettingsGroups.length > 0 && (
          <div className="flex-none border-t border-slate-200/85 bg-slate-50/90 p-2.5 dark:border-[#1E2E4A] dark:bg-[#0B1220]/70">
            <button
              type="button"
              data-sidebar-flyout-trigger="true"
              onClick={(e) => {
                if (compact) {
                  openCompactFlyout(e, 'settings', at('sidebar.settings'), visibleSettingsGroups);
                } else {
                  setInSettingsView((prev) => !prev);
                }
              }}
              onMouseEnter={(e) => (compact ? showFloatingTooltip(e, at('sidebar.settings')) : undefined)}
              onMouseLeave={compact ? hideFloatingTooltip : undefined}
              onFocus={(e) => (compact ? showFloatingTooltip(e, at('sidebar.settings')) : undefined)}
              onBlur={compact ? hideFloatingTooltip : undefined}
              aria-label={compact ? at('sidebar.settings') : undefined}
              aria-expanded={compact ? flyout?.key === 'settings' : inSettingsView}
              className={cn(
                'flex min-h-[44px] md:min-h-[40px] w-full items-center rounded-xl border text-[13px] font-semibold transition-all cursor-pointer',
                compact ? 'justify-center px-0' : 'justify-between gap-2.5 px-3',
                inSettingsView || isSettingsRouteActive || flyout?.key === 'settings'
                  ? 'border-[#F47125]/40 bg-[#F47125]/12 text-[#C2410C] shadow-xs dark:border-[#F47125]/45 dark:bg-[#F47125]/18 dark:text-[#FF8A47]'
                  : 'border-slate-200/90 bg-white text-[#17263E] hover:border-[#F47125]/35 hover:bg-slate-100/70 dark:border-[#23334F] dark:bg-[#131E33] dark:text-slate-200 dark:hover:border-[#F47125]/40 dark:hover:bg-[#182640]',
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Settings className="h-[18px] w-[18px] shrink-0" />
                {!compact && <span className="truncate">{at('sidebar.settings')}</span>}
              </span>
              {!compact && <ChevronRight className="h-4 w-4 shrink-0 opacity-75" />}
            </button>
          </div>
        )}
      </aside>

      {/* Compact Desktop Flyout Panel for Main Groups & Settings */}
      {compact && flyout && (
        <div
          ref={flyoutRef}
          role="dialog"
          aria-label={flyout.title}
          style={{ top: flyout.top, left: 84 }}
          className="print:hidden admin-scrollbar fixed z-[65] hidden md:block w-60 max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl dark:border-[#23334F] dark:bg-[#131E33] animate-sidebar-view"
        >
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 px-2 pb-1.5 dark:border-[#1E2E4A]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#F47125]">
              {flyout.title}
            </span>
            <button
              type="button"
              onClick={() => setFlyout(null)}
              aria-label={at('common.close')}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#182640] dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {flyout.groups.map((group, idx) => (
              <div
                key={group.key}
                className={cn(
                  idx > 0 && 'border-t border-slate-100 dark:border-[#1E2E4A] pt-2',
                )}
              >
                {flyout.groups.length > 1 && (
                  <p className="px-2 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => renderNavLink(item, false))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fixed-position tooltip for collapsed icon-only sidebar (never clipped by scroll) */}
      {compact && tooltip && !flyout && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="pointer-events-none fixed z-[70] -translate-y-1/2 hidden md:block rounded-lg border border-slate-200 bg-[#0F1A2C] px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg dark:border-slate-700 dark:bg-slate-800 whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
};
