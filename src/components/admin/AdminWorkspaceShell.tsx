import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Outlet } from 'react-router-dom';
import { AdminLanguageProvider } from '../../context/AdminLanguageContext';
import { useSettings } from '../../hooks/useSettings';

export const AdminWorkspaceShell: React.FC = () => {
  const { settings } = useSettings();
  const faviconUrl = settings.favicon_url?.trim() || '/favicon-32x32.png';

  return (
    <AdminLanguageProvider>
      <Helmet>
        <title>MartBari Admin</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" type="image/png" href={faviconUrl} />
        <link rel="shortcut icon" href={faviconUrl} />
      </Helmet>
      <Outlet />
    </AdminLanguageProvider>
  );
};
