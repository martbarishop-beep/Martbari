import React, { useEffect, useState } from 'react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { useSettings } from '../../hooks/useSettings';
import { cn } from '../../lib/utils';

interface AdminBrandLogoProps {
  /** 'dark' for dark navy sidebar, 'light' for white login card / topbar */
  tone?: 'dark' | 'light';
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
  tone = 'dark',
  collapsed = false,
  iconOnly = false,
  badge,
  suffix,
  subtitle,
  iconSizeClassName = 'h-9 w-9',
  className,
}) => {
  const { at } = useAdminLanguage();
  const { settings } = useSettings();

  const logoSrc = settings.logo_url?.trim() || '/logo-icon.png';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoSrc]);

  const showCompact = collapsed || iconOnly;
  const firstTextClass = tone === 'dark' ? 'text-white' : 'text-[#0F1A2C]';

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
              'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase whitespace-nowrap',
              tone === 'dark'
                ? 'bg-white/15 text-white/85'
                : 'bg-[#17263E]/10 text-[#17263E]',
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
          'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px]',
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
              <span className="text-[var(--brand-orange)]">{at('brand.nameSecond')}</span>
              {suffix ? <span className={firstTextClass}> {suffix}</span> : null}
            </span>
            {badge && (
              <span
                className={cn(
                  'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                  tone === 'dark'
                    ? 'bg-white/15 text-white/85'
                    : 'bg-[#17263E]/10 text-[#17263E]',
                )}
              >
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="truncate text-xs text-[#5B6577] leading-[1.4]">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
};
