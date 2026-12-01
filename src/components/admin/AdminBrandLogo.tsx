import React, { useEffect, useState } from 'react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { useSettings } from '../../hooks/useSettings';
import { cn } from '../../lib/utils';

interface AdminBrandLogoProps {
  /** 'auto' adapts to light/dark theme; 'dark' forces light text for dark surfaces; 'light' forces dark text */
  tone?: 'auto' | 'dark' | 'light';
  /** When true (e.g. collapsed desktop sidebar or compact topbar), show only the icon mark */
  collapsed?: boolean;
  /** Show only the icon mark without adjacent text while preserving fallback to "MartBari" */
  iconOnly?: boolean;
  /** Optional small badge next to brand name (e.g. "Admin") */
  badge?: string;
  /** Optional suffix after brand name (e.g. "Admin" on login title) */
  suffix?: string;
  /** Optional subtitle below brand title */
  subtitle?: string;
  /** Icon container size class override */
  iconSizeClassName?: string;
  className?: string;
}

export const AdminBrandLogo: React.FC<AdminBrandLogoProps> = ({
  tone = 'auto',
  collapsed = false,
  iconOnly = false,
  badge,
  suffix,
  subtitle,
  iconSizeClassName = 'h-9 w-9',
  className,
}) => {
  const { at } = useAdminLanguage();
  const { isDark } = useAdminTheme();
  const { settings } = useSettings();

  const logoSrc = settings.logo_url?.trim() || '/logo-icon.png';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoSrc]);

  const showCompact = collapsed || iconOnly;
  const resolvedDarkSurface = tone === 'dark' || (tone === 'auto' && isDark);
  const firstTextClass = resolvedDarkSurface ? 'text-slate-100' : 'text-[#0F1A2C]';
  const badgeClass = resolvedDarkSurface
    ? 'bg-white/12 text-slate-200 border border-white/10'
    : 'bg-[#17263E]/8 text-[#17263E] border border-[#17263E]/10';
  const iconFrameClass = resolvedDarkSurface
    ? 'bg-white/10 ring-1 ring-white/15'
    : 'bg-slate-100/80 ring-1 ring-slate-200/80';

  if (imgFailed) {
    return (
      <div className={cn('inline-flex items-center gap-2 min-w-0', className)}>
        <span
          className={cn(
            'inline-flex items-center font-bold tracking-tight whitespace-nowrap',
            showCompact ? 'text-xs' : 'text-base sm:text-lg',
            firstTextClass,
          )}
        >
          MartBari
        </span>
        {!showCompact && badge && (
          <span
            className={cn(
              'rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase whitespace-nowrap',
              badgeClass,
            )}
          >
            {badge}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] p-1 transition-colors',
          iconFrameClass,
          iconSizeClassName,
        )}
      >
        <img
          src={logoSrc}
          alt="MartBari"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>

      {!showCompact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate text-base sm:text-lg font-bold tracking-tight leading-[1.3]">
              <span className={firstTextClass}>{at('brand.nameFirst')}</span>
              <span className="text-[#F47125]">{at('brand.nameSecond')}</span>
              {suffix ? <span className={firstTextClass}> {suffix}</span> : null}
            </span>
            {badge && (
              <span
                className={cn(
                  'shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                  badgeClass,
                )}
              >
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p
              className={cn(
                'truncate text-xs leading-[1.4]',
                resolvedDarkSurface ? 'text-slate-400' : 'text-[#5B6577]',
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
