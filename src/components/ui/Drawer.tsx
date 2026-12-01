import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { acquireBodyScrollLock } from '../../lib/scrollLock';
import { cn } from '../../lib/utils';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  position?: 'left' | 'right';
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  position = 'right',
  children,
  footer,
  widthClass = 'max-w-sm',
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const releaseScrollLock = acquireBodyScrollLock();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      releaseScrollLock();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh]"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Drawer'}
    >
      <div
        className="fixed inset-0 bg-[#0F1A2C]/65"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'relative z-10 flex h-[100dvh] w-full flex-col bg-white shadow-card dark:bg-[#131E33] dark:text-slate-100',
          widthClass,
          position === 'right' ? 'ml-auto' : 'mr-auto',
        )}
      >
        <div className="flex items-center justify-between border-b border-[#17263E]/10 px-5 py-4 shrink-0 dark:border-[#1E2E4A]">
          {title ? (
            <h2 className="text-base font-semibold text-[#0F1A2C] dark:text-slate-100">{title}</h2>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] text-[#5B6577] hover:bg-[#F5F7FA] hover:text-[#0F1A2C] dark:text-slate-400 dark:hover:bg-[#182640] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="admin-scrollbar flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>

        {footer && (
          <div className="border-t border-[#17263E]/10 bg-[#F5F7FA] px-5 py-4 shrink-0 dark:border-[#1E2E4A] dark:bg-[#0E1729]">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
};
