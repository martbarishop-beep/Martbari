import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Outlet } from 'react-router-dom';
import { AdminLanguageProvider } from '../../context/AdminLanguageContext';
import { AdminThemeProvider } from '../../context/AdminThemeContext';
import { useSettings } from '../../hooks/useSettings';

import { Spinner } from '../ui/Spinner';

export const AdminWorkspaceShell: React.FC = () => {
  const { settings } = useSettings();
  const faviconUrl = settings.favicon_url?.trim() || '/favicon-32x32.png';

  return (
    <AdminThemeProvider>
      <AdminLanguageProvider>
        <Helmet>
          <title>MartBari Admin</title>
          <meta name="robots" content="noindex, nofollow" />
          <link rel="icon" type="image/png" href={faviconUrl} />
          <link rel="shortcut icon" href={faviconUrl} />
        </Helmet>
        <React.Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] dark:bg-[#0B1220]">
              <div className="flex flex-col items-center gap-3">
                <Spinner size="lg" className="text-[#F47125]" />
                <p className="text-xs font-semibold text-[#5B6577] dark:text-slate-400">
                  Loading workspace...
                </p>
              </div>
            </div>
          }
        >
          <Outlet />
        </React.Suspense>
      </AdminLanguageProvider>
    </AdminThemeProvider>
  );
};
