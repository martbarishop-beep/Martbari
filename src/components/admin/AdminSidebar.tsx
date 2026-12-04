import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  Database,
  FileText,
  FolderTree,
  History,
  Image,
  LayoutDashboard,
  Megaphone,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Ticket,
  Truck,
  UserCog,
  Users,
  Wallet,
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
  const [scrollShadows, setScrollShadows] = useState({ top: false, bottom: false });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const compact = isCollapsed && !isOpen;

  // Fetch pending orders badge count
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const fetchPending = async () => {
      try {
        const { data } = await client
          .from('orders')
          .select('*')
          .eq('status', 'pending');
        if (active && data) {
          const validCount = (data as Array<{ is_void?: boolean; is_test?: boolean }>).filter(
            (o) => !o.is_void && !o.is_test,
          ).length;
          setPendingOrdersCount(validCount);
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

  // Flat single-level workflow menu ordered top-to-bottom with subtle dividers between sections
  const menuSegments = useMemo<SidebarItem[][]>(
    () => [
      // 1-5: Dashboard & Product Setup
      [
        { label: at('nav.dashboard'), to: '/admin', icon: LayoutDashboard, exact: true, show: true },
        { label: at('nav.categories'), to: '/admin/categories', icon: FolderTree, show: canAccess('catalog') },
        { label: at('nav.brands'), to: '/admin/brands', icon: Award, show: canAccess('catalog') },
        { label: at('nav.products'), to: '/admin/products', icon: Package, show: canAccess('catalog') },
      ],
      // 6-8: Supply & Stock
      [
        { label: at('nav.suppliers'), to: '/admin/suppliers', icon: Building2, show: canAccess('catalog') },
        { label: at('nav.supplierOrders'), to: '/admin/supplier-orders', icon: ClipboardList, show: true },
        { label: at('nav.inventory'), to: '/admin/inventory', icon: Boxes, show: canAccess('catalog') },
      ],
      // 9-12: Sales
      [
        {
          label: at('nav.orders'),
          to: '/admin/orders',
          icon: ShoppingBag,
          show: true,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
        },
        { label: at('nav.customers'), to: '/admin/customers', icon: Users, show: true },
        { label: at('nav.reviews'), to: '/admin/reviews', icon: Star, show: canAccess('catalog') },
        { label: at('nav.coupons'), to: '/admin/coupons', icon: Ticket, show: canAccess('catalog') },
      ],
      // 13-16: Delivery & Accounts
      [
        { label: at('nav.couriers'), to: '/admin/couriers', icon: Truck, show: canAccess('catalog') },
        { label: at('nav.payments'), to: '/admin/payments', icon: Wallet, show: canAccess('reports') },
        { label: at('nav.expenses'), to: '/admin/expenses', icon: Receipt, show: canAccess('reports') },
        { label: at('nav.reports'), to: '/admin/reports', icon: BarChart3, show: canAccess('reports') },
      ],
      // 17-19: Content & Marketing
      [
        { label: at('nav.banners'), to: '/admin/banners', icon: Image, show: canAccess('catalog') },
        { label: at('nav.campaigns'), to: '/admin/campaigns', icon: Megaphone, show: canAccess('catalog') },
        { label: at('nav.pages'), to: '/admin/pages', icon: FileText, show: canAccess('catalog') },
      ],
      // 19-22: Admin & Tools
      [
        { label: at('nav.staff'), to: '/admin/staff', icon: UserCog, show: canAccess('staff') },
        { label: at('nav.activity'), to: '/admin/activity', icon: History, show: role === 'admin' || role === 'manager' },
        { label: at('nav.backup'), to: '/admin/backup', icon: Database, show: role === 'admin' || role === 'manager' },
        { label: at('nav.demoData'), to: '/admin/demo-data', icon: Sparkles, show: role === 'admin' || role === 'manager' },
      ],
    ],
    [at, canAccess, pendingOrdersCount, role],
  );

  const visibleSegments = useMemo(
    () =>
      menuSegments
        .map((segment) => segment.filter((item) => item.show))
        .filter((segment) => segment.length > 0),
    [menuSegments],
  );

  const settingsItem = useMemo<SidebarItem>(
    () => ({
      label: at('nav.settings'),
      to: '/admin/settings',
      icon: Settings,
      show: canAccess('settings'),
    }),
    [at, canAccess],
  );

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
  }, [updateScrollShadows, compact, isOpen, visibleSegments]);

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
  }, [location.pathname, compact, isOpen, updateScrollShadows]);

  // Clear tooltip when exiting compact mode
  useEffect(() => {
    if (!compact) {
      setTooltip(null);
    }
  }, [compact]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const showFloatingTooltip = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>, label: string) => {
    if (!compact) return;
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

  const renderNavLink = (item: SidebarItem) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.exact}
        onClick={onClose}
        onMouseEnter={(e) => (compact ? showFloatingTooltip(e, item.label) : undefined)}
        onMouseLeave={compact ? hideFloatingTooltip : undefined}
        onFocus={(e) => (compact ? showFloatingTooltip(e, item.label) : undefined)}
        onBlur={compact ? hideFloatingTooltip : undefined}
        aria-label={compact ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'group relative flex min-h-[44px] md:min-h-[40px] items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none',
            compact && 'md:justify-center md:px-0',
            isActive
              ? 'bg-[#F47125]/10 text-[#C2410C] font-semibold dark:bg-[#F47125]/15 dark:text-[#FF8A47] before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#F47125]'
              : 'text-[#475569] hover:bg-slate-100/90 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white',
          )
        }
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {!compact && <span className="truncate flex-1">{item.label}</span>}
        {typeof item.badge === 'number' && !compact && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F47125] px-1.5 text-[10px] font-bold text-white tabular-nums">
            {item.badge}
          </span>
        )}
        {typeof item.badge === 'number' && compact && (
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

      {/* Fixed Full-Height Sidebar (Top Logo+Toggle, Flat Scrollable List, Bottom Store Settings) */}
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
            onClick={onClose}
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

        {/* 2. MIDDLE SECTION (flex-1 min-h-0): Flat Main Menu List with Independent Scroll */}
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
              compact ? 'px-2.5 py-2.5' : 'px-3 py-2.5',
            )}
          >
            <div className="space-y-0.5">
              {visibleSegments.map((segment, segIdx) => (
                <React.Fragment key={`seg-${segIdx}`}>
                  {segIdx > 0 && (
                    <div
                      role="separator"
                      className="my-2 border-t border-slate-200/80 dark:border-[#1E2E4A]"
                    />
                  )}
                  {segment.map((item) => renderNavLink(item))}
                </React.Fragment>
              ))}
            </div>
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

        {/* 3. BOTTOM SECTION (flex-none): ONLY Store Settings pinned at the bottom */}
        {settingsItem.show && (
          <div className="flex-none border-t border-slate-200/90 bg-slate-50/90 p-2.5 dark:border-[#1E2E4A] dark:bg-[#0B1220]/75">
            <NavLink
              to={settingsItem.to}
              onClick={onClose}
              onMouseEnter={(e) => (compact ? showFloatingTooltip(e, settingsItem.label) : undefined)}
              onMouseLeave={compact ? hideFloatingTooltip : undefined}
              onFocus={(e) => (compact ? showFloatingTooltip(e, settingsItem.label) : undefined)}
              onBlur={compact ? hideFloatingTooltip : undefined}
              aria-label={compact ? settingsItem.label : undefined}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-[44px] md:min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none',
                  compact && 'md:justify-center md:px-0',
                  isActive
                    ? 'bg-[#F47125]/10 text-[#C2410C] font-semibold dark:bg-[#F47125]/15 dark:text-[#FF8A47] before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#F47125]'
                    : 'text-[#475569] hover:bg-white hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#131E33] dark:hover:text-white',
                )
              }
            >
              <Settings className="h-[18px] w-[18px] shrink-0" />
              {!compact && <span className="truncate flex-1">{settingsItem.label}</span>}
            </NavLink>
          </div>
        )}
      </aside>

      {/* Fixed-position tooltip for collapsed icon-only sidebar (never clipped by scroll) */}
      {compact && tooltip && (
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
