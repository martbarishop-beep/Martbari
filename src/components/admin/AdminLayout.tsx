import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { Spinner } from '../ui/Spinner';
import { ErrorBoundary } from '../ErrorBoundary';
import { AdminHeader } from './AdminHeader';
import { AdminSidebar } from './AdminSidebar';

const SIDEBAR_COLLAPSE_KEY = 'martbari_admin_sidebar_collapsed';

function getInitialSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
    // Tablet intermediate viewport (md to <lg): default to compact icon rail
    return window.innerWidth >= 768 && window.innerWidth < 1024;
  } catch {
    return false;
  }
}

// Web Audio API synthesized chime for incoming real-time orders
function playOrderChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // Ignore audio autoplay restrictions
  }
}

export const AdminLayout: React.FC = () => {
  const { user, profile, role, loading, canAccess } = useAdminAuth();
  const { adminLang, at } = useAdminLanguage();
  const { showToast } = useToast();
  const location = useLocation();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(getInitialSidebarCollapsed);

  const handleToggleCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Close mobile drawer if viewport expands past mobile breakpoint
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Supabase Realtime listener for incoming orders (only when authenticated with verified staff profile)
  useEffect(() => {
    const client = supabase;
    if (!client || !user || !profile) return;

    const channel = client
      .channel('admin-realtime-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const newOrder = payload.new as {
            order_number?: string;
            customer_name?: string;
            total?: number;
          };
          playOrderChime();
          showToast(
            {
              type: 'warning',
              title:
                adminLang === 'bn'
                  ? `নতুন অর্ডার এসেছে: ${newOrder.order_number ?? 'Order'}`
                  : `New Order Received: ${newOrder.order_number ?? 'Order'}`,
              description:
                adminLang === 'bn'
                  ? `${newOrder.customer_name ?? 'কাস্টমার'} ৳${newOrder.total ?? 0} টাকার অর্ডার দিয়েছেন`
                  : `${newOrder.customer_name ?? 'Customer'} placed an order of ৳${newOrder.total ?? 0}`,
            },
            6000,
          );
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [user, profile, showToast, adminLang]);

  // Handle route authorization guards
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] dark:bg-[#0B1220]">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" className="text-[#F47125]" />
          <p className="text-xs font-semibold text-[#5B6577] dark:text-slate-400">
            {at('common.verifying')}
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated -> redirect to login
  if (!user || !profile) {
    return (
      <Navigate
        to="/admin/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  // Path permission guards (mirroring AdminSidebar visibility)
  const path = location.pathname;
  if (path.startsWith('/admin/staff') && !canAccess('staff')) {
    return <Navigate to="/admin" replace />;
  }
  if (path.startsWith('/admin/settings') && !canAccess('settings')) {
    return <Navigate to="/admin" replace />;
  }
  if (
    (path.startsWith('/admin/products') ||
      path.startsWith('/admin/categories') ||
      path.startsWith('/admin/brands') ||
      path.startsWith('/admin/suppliers') ||
      path.startsWith('/admin/inventory') ||
      path.startsWith('/admin/reviews') ||
      path.startsWith('/admin/coupons') ||
      path.startsWith('/admin/couriers') ||
      path.startsWith('/admin/banners') ||
      path.startsWith('/admin/campaigns') ||
      path.startsWith('/admin/pages')) &&
    !canAccess('catalog')
  ) {
    return <Navigate to="/admin" replace />;
  }
  if (
    (path.startsWith('/admin/payments') ||
      path.startsWith('/admin/expenses') ||
      path.startsWith('/admin/reports')) &&
    !canAccess('reports')
  ) {
    return <Navigate to="/admin" replace />;
  }
  if (
    (path.startsWith('/admin/activity') ||
      path.startsWith('/admin/backup') ||
      path.startsWith('/admin/demo-data')) &&
    role !== 'admin' &&
    role !== 'manager'
  ) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div
      lang={adminLang}
      className={`admin-shell flex min-h-screen overflow-x-clip bg-[#F4F6FA] text-[#0F1A2C] dark:bg-[#0B1220] dark:text-slate-100 antialiased transition-colors duration-150 print:min-h-0 print:bg-white print:text-[#0F1A2C] ${
        adminLang === 'bn' ? 'font-bangla' : 'font-english'
      }`}
    >
      {/* Fixed Full-Height Sidebar */}
      <AdminSidebar
        isOpen={isSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area (offset matches fixed sidebar width on md+) */}
      <div
        className={`flex flex-1 flex-col min-w-0 min-h-screen transition-[margin] duration-200 ease-out print:ml-0 ${
          isSidebarCollapsed ? 'md:ml-[76px]' : 'md:ml-64'
        }`}
      >
        <AdminHeader onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />
        <main className="flex-1 p-3 sm:p-4 lg:p-5 max-w-[1440px] w-full mx-auto min-w-0 print:p-0 print:max-w-none">
          <ErrorBoundary compact>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
