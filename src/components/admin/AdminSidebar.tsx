import React, { useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  CreditCard,
  Database,
  FileText,
  FolderTree,
  History,
  Image,
  LayoutDashboard,
  Navigation,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { AdminBrandLogo } from './AdminBrandLogo';

interface AdminSidebarProps {
  isOpen: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isOpen,
  isCollapsed = false,
  onToggleCollapse,
  onClose,
}) => {
  const { role, canAccess } = useAdminAuth();
  const { at } = useAdminLanguage();
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const compact = isCollapsed && !isOpen;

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

  useEffect(() => {
    if (!compact) {
      setTooltip(null);
    }
  }, [compact]);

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

  // Track open/closed state of settings groups, defaulting to open
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    sales: true,
    catalog: true,
    procurement: true,
    marketing: true,
    productSetup: true,
    supplierDelivery: true,
    storeConfig: true,
    dataTools: true,
    adminSecurity: true,
  });

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const mainGroups = [
    {
      key: 'sales',
      title: at('sidebar.group.sales'),
      items: [
        { label: at('nav.dashboard'), to: '/admin', icon: LayoutDashboard, exact: true, show: true },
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
      items: [
        { label: at('nav.products'), to: '/admin/products', icon: Package, show: canAccess('catalog') },
        { label: at('nav.inventory'), to: '/admin/inventory', icon: Archive, show: canAccess('catalog') },
      ],
    },
    {
      key: 'procurement',
      title: at('sidebar.group.procurement'),
      items: [
        { label: at('nav.supplierOrders'), to: '/admin/supplier-orders', icon: Truck, show: true },
        { label: at('nav.couriers'), to: '/admin/couriers', icon: Navigation, show: canAccess('catalog') },
        { label: at('nav.suppliers'), to: '/admin/suppliers', icon: Truck, show: canAccess('catalog') },
        { label: at('nav.payments'), to: '/admin/payments', icon: CreditCard, show: canAccess('reports') },
        { label: at('nav.expenses'), to: '/admin/expenses', icon: Receipt, show: canAccess('reports') },
        { label: at('nav.reports'), to: '/admin/reports', icon: BarChart3, show: canAccess('reports') },
      ],
    },
    {
      key: 'marketing',
      title: at('sidebar.group.marketing'),
      items: [
        { label: at('nav.banners'), to: '/admin/banners', icon: Image, show: canAccess('catalog') },
        { label: at('nav.pages'), to: '/admin/pages', icon: FileText, show: canAccess('catalog') },
      ],
    },
  ];

  const settingsGroups = [
    {
      key: 'productSetup',
      title: at('sidebar.group.productSetup'),
      items: [
        { label: at('nav.categories'), to: '/admin/categories', icon: FolderTree, show: canAccess('catalog') },
        { label: at('nav.brands'), to: '/admin/brands', icon: Tag, show: canAccess('catalog') },
      ],
    },
    {
      key: 'supplierDelivery',
      title: at('sidebar.group.supplierDelivery'),
      items: [
        { label: at('nav.suppliers'), to: '/admin/suppliers', icon: Truck, show: canAccess('catalog') },
        { label: at('nav.couriers'), to: '/admin/couriers', icon: Navigation, show: canAccess('catalog') },
      ],
    },
    {
      key: 'storeConfig',
      title: at('sidebar.group.storeConfig'),
      items: [
        { label: at('nav.settings'), to: '/admin/settings', icon: Settings, show: canAccess('settings') },
      ],
    },
    {
      key: 'dataTools',
      title: at('sidebar.group.dataTools'),
      items: [
        { label: at('nav.backup'), to: '/admin/backup', icon: Database, show: role === 'admin' || role === 'manager' },
        { label: at('nav.demoData'), to: '/admin/demo-data', icon: Image, show: role === 'admin' || role === 'manager' },
      ],
    },
    {
      key: 'adminSecurity',
      title: at('sidebar.group.adminSecurity'),
      items: [
        { label: at('nav.staff'), to: '/admin/staff', icon: Users, show: canAccess('staff') },
        { label: at('nav.activity'), to: '/admin/activity', icon: History, show: role === 'admin' || role === 'manager' },
      ],
    },
  ];

  const renderGroupList = (groups: typeof mainGroups) => {
    return groups
      .map((group) => ({
        ...group,
        visibleItems: group.items.filter((item) => item.show),
      }))
      .filter((group) => group.visibleItems.length > 0)
      .map((group, groupIdx) => {
        const hasActiveItem = group.visibleItems.some((item) =>
          item.exact ? window.location.pathname === item.to : window.location.pathname.startsWith(item.to),
        );
        const isOpen = openGroups[group.key] || hasActiveItem;

        return (
          <div
            key={group.key}
            className={cn(
              groupIdx > 0 && 'border-t border-slate-200/70 dark:border-[#1E2E4A] pt-3',
            )}
          >
            {!compact && (
              <button
                type="button"
                onClick={() => toggleGroup(group.key)}
                className="flex w-full items-center justify-between px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors cursor-pointer"
              >
                <span>{group.title}</span>
                <span className="text-[10px] opacity-75">{isOpen ? '▾' : '▸'}</span>
              </button>
            )}
            {(isOpen || compact) && (
              <div className="space-y-1">
                {group.visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.exact}
                      onClick={onClose}
                      ref={(node) => {
                        if (node && (node.classList.contains('bg-[#F47125]/10') || node?.getAttribute('aria-current') === 'page')) {
                          try {
                            node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                          } catch {}
                        }
                      }}
                      onMouseEnter={(e) => showFloatingTooltip(e, item.label)}
                      onMouseLeave={hideFloatingTooltip}
                      onFocus={(e) => showFloatingTooltip(e, item.label)}
                      onBlur={hideFloatingTooltip}
                      aria-label={compact ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex min-h-[44px] md:min-h-[39px] items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150',
                          compact && 'md:justify-center md:px-0',
                          isActive
                            ? 'bg-[#F47125]/10 text-[#C2410C] font-semibold dark:bg-[#F47125]/15 dark:text-[#FF8A47] before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-[#F47125]'
                            : 'text-[#475569] hover:bg-slate-100/90 hover:text-[#0F1A2C] dark:text-slate-300 dark:hover:bg-[#16233B] dark:hover:text-white',
                        )
                      }
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      {!compact && <span className="truncate flex-1">{item.label}</span>}
                      {'badge' in item && typeof item.badge === 'number' && !compact && (
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F47125] px-1.5 text-[10px] font-bold text-white tabular-nums">
                          {item.badge}
                        </span>
                      )}
                      {'badge' in item && typeof item.badge === 'number' && compact && (
                        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F47125] ring-2 ring-white dark:ring-[#0E1729]" />
                      )}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        );
      });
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

      {/* Sidebar container: Logo + Menu + Bottom Collapse Button ONLY */}
      <aside
        aria-label="Admin navigation"
        className={cn(
          'print:hidden fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/85 bg-white text-[#0F1A2C] dark:border-[#1E2E4A] dark:bg-[#0E1729] dark:text-slate-100 transition-[width,transform,background-color,border-color] duration-200 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 shrink-0',
          compact ? 'w-72 max-w-[85vw] md:w-[76px]' : 'w-72 max-w-[85vw] md:w-64',
          isOpen ? 'translate-x-0 shadow-2xl md:shadow-none' : '-translate-x-full md:translate-x-0',
        )}
      >
        {/* Brand header */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-slate-200/80 dark:border-[#1E2E4A]',
            compact ? 'justify-between px-4 md:justify-center md:px-2' : 'justify-between px-4',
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
              iconSizeClassName="h-9 w-9"
            />
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label={at('sidebar.closeMenu')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white md:hidden cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Navigation list */}
        <nav
          className={cn(
            'admin-scrollbar flex-1 overflow-y-auto overflow-x-hidden py-4',
            compact ? 'px-3 md:px-2.5 space-y-4' : 'px-3 space-y-5',
          )}
        >
          {/* Main Navigation Groups */}
          <div className="space-y-4">{renderGroupList(mainGroups)}</div>

          {/* Settings Section at Bottom with clear divider */}
          <div className="pt-5 mt-5 border-t-2 border-slate-200/90 dark:border-[#23334F]">
            {!compact && (
              <div className="flex items-center gap-2 px-3 mb-3 text-xs font-bold uppercase tracking-wider text-[#F47125]">
                <Settings className="h-4 w-4" />
                <span>{at('sidebar.settingsSection')}</span>
              </div>
            )}
            <div className="space-y-4">{renderGroupList(settingsGroups)}</div>
          </div>
        </nav>

        {/* Bottom Collapse Toggle Button (Tablet & Desktop) */}
        {onToggleCollapse && (
          <div className="hidden md:block shrink-0 border-t border-slate-200/80 dark:border-[#1E2E4A] p-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              onMouseEnter={(e) =>
                showFloatingTooltip(
                  e,
                  compact ? at('sidebar.expand') : at('sidebar.collapse'),
                )
              }
              onMouseLeave={hideFloatingTooltip}
              onFocus={(e) =>
                showFloatingTooltip(
                  e,
                  compact ? at('sidebar.expand') : at('sidebar.collapse'),
                )
              }
              onBlur={hideFloatingTooltip}
              aria-label={compact ? at('sidebar.expand') : at('sidebar.collapse')}
              className={cn(
                'flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-xs font-semibold text-[#5B6577] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:bg-[#16233B] dark:hover:text-slate-100 transition-colors cursor-pointer',
                compact && 'justify-center px-0',
              )}
            >
              {compact ? (
                <PanelLeftOpen className="h-[18px] w-[18px] shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{at('sidebar.collapse')}</span>
                </>
              )}
            </button>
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
