import React, { useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  Database,
  FileText,
  FolderTree,
  History,
  Image,
  LayoutDashboard,
  LogOut,
  Navigation,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  Users,
  X,
  CreditCard,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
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
  const { role, profile, canAccess, signOut } = useAdminAuth();
  const { at } = useAdminLanguage();
  const navigate = useNavigate();
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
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

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login');
  };

  const navGroups = [
    {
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
        { label: at('nav.supplierOrders'), to: '/admin/supplier-orders', icon: Truck, show: true },
        { label: at('nav.payments'), to: '/admin/payments', icon: CreditCard, show: canAccess('reports') },
        { label: at('nav.expenses'), to: '/admin/expenses', icon: Receipt, show: canAccess('reports') },
        { label: at('nav.customers'), to: '/admin/customers', icon: Users, show: true },
      ],
    },
    {
      title: at('sidebar.group.catalog'),
      items: [
        { label: at('nav.products'), to: '/admin/products', icon: Package, show: canAccess('catalog') },
        { label: at('nav.categories'), to: '/admin/categories', icon: FolderTree, show: canAccess('catalog') },
        { label: at('nav.brands'), to: '/admin/brands', icon: Tag, show: canAccess('catalog') },
        { label: at('nav.suppliers'), to: '/admin/suppliers', icon: Truck, show: canAccess('catalog') },
        { label: at('nav.couriers'), to: '/admin/couriers', icon: Navigation, show: canAccess('catalog') },
        { label: at('nav.inventory'), to: '/admin/inventory', icon: Archive, show: canAccess('catalog') },
      ],
    },
    {
      title: at('sidebar.group.marketing'),
      items: [
        { label: at('nav.coupons'), to: '/admin/coupons', icon: Tag, show: canAccess('catalog') },
        { label: at('nav.reviews'), to: '/admin/reviews', icon: ShieldCheck, show: canAccess('catalog') },
        { label: at('nav.banners'), to: '/admin/banners', icon: Image, show: canAccess('catalog') },
        { label: at('nav.pages'), to: '/admin/pages', icon: FileText, show: canAccess('catalog') },
      ],
    },
    {
      title: at('sidebar.group.admin'),
      items: [
        { label: at('nav.reports'), to: '/admin/reports', icon: BarChart3, show: canAccess('reports') },
        { label: at('nav.settings'), to: '/admin/settings', icon: Settings, show: canAccess('settings') },
        { label: at('nav.staff'), to: '/admin/staff', icon: Users, show: canAccess('staff') },
        { label: at('nav.activity'), to: '/admin/activity', icon: History, show: role === 'admin' || role === 'manager' },
        { label: at('nav.backup'), to: '/admin/backup', icon: Database, show: role === 'admin' || role === 'manager' },
        { label: at('nav.demoData'), to: '/admin/demo-data', icon: Image, show: role === 'admin' || role === 'manager' },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="print:hidden fixed inset-0 z-40 bg-[#0F1A2C]/60 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={cn(
          'print:hidden fixed inset-y-0 left-0 z-50 flex flex-col bg-[#17263E] text-white transition-all duration-200 ease-in-out lg:static lg:translate-x-0 shadow-card',
          compact ? 'w-64 lg:w-[76px]' : 'w-64',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand header */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-white/10',
            compact ? 'justify-between px-4 lg:justify-center lg:px-2' : 'justify-between px-4',
          )}
        >
          <Link
            to="/admin"
            onClick={onClose}
            className="flex items-center min-w-0"
            title="MartBari Admin"
          >
            <AdminBrandLogo
              tone="dark"
              collapsed={compact}
              badge={at('sidebar.adminBadge')}
              iconSizeClassName="h-9 w-9"
            />
          </Link>

          {onToggleCollapse && !compact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {onToggleCollapse && compact && (
          <div className="hidden lg:flex justify-center border-b border-white/10 py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* User Card */}
        <div className={cn('border-b border-white/10', compact ? 'p-3 lg:px-2' : 'p-4')}>
          <div className={cn('flex items-center gap-3', compact && 'lg:justify-center')}>
            <div
              title={profile?.full_name || 'Admin User'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#F47125]"
            >
              {profile?.full_name?.charAt(0).toUpperCase() || 'A'}
            </div>
            {!compact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {profile?.full_name || 'Admin User'}
                </p>
                <span className="inline-block rounded bg-[#F47125]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F47125]">
                  {role ?? 'Staff'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation list */}
        <div className={cn('flex-1 overflow-y-auto py-4 space-y-6', compact ? 'px-3 lg:px-2' : 'px-3')}>
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => item.show);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title}>
                {!compact && (
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-white/45 mb-2">
                    {group.title}
                  </p>
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.exact}
                        onClick={onClose}
                        title={compact ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'relative flex min-h-[38px] items-center gap-3 rounded-[8px] px-3 text-xs font-semibold transition-colors',
                            compact && 'lg:justify-center lg:px-0',
                            isActive
                              ? 'bg-[#F47125] text-white shadow-sm'
                              : 'text-white/75 hover:bg-white/10 hover:text-white',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!compact && <span className="truncate flex-1">{item.label}</span>}
                        {'badge' in item && typeof item.badge === 'number' && !compact && (
                          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/20 px-1.5 text-[10px] font-bold text-white tabular-nums">
                            {item.badge}
                          </span>
                        )}
                        {'badge' in item && typeof item.badge === 'number' && compact && (
                          <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-white" />
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Footer Actions: View Store & Logout */}
        <div className="border-t border-white/10 p-3 space-y-1">
          <Link
            to="/bn"
            target="_blank"
            title={compact ? at('nav.viewStorefront') : undefined}
            className={cn(
              'flex min-h-[38px] items-center gap-3 rounded-[8px] px-3 text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white transition-colors',
              compact && 'lg:justify-center lg:px-0',
            )}
          >
            <Store className="h-4 w-4 shrink-0 text-[#F47125]" />
            {!compact && <span>{at('nav.viewStorefront')}</span>}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={compact ? at('nav.signOut') : undefined}
            className={cn(
              'flex min-h-[38px] w-full items-center gap-3 rounded-[8px] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer',
              compact && 'lg:justify-center lg:px-0',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!compact && <span>{at('nav.signOut')}</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
