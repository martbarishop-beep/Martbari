import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Info, X } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';

export interface InfoTipButtonProps {
  tip: string;
  label?: string;
  className?: string;
}

export const InfoTipButton: React.FC<InfoTipButtonProps> = ({ tip, label, className }) => {
  const { at } = useAdminLanguage();
  const [open, setOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setMobileSheetOpen(true);
    } else {
      setOpen((prev) => !prev);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 640) {
          setOpen(true);
        }
      }}
      onMouseLeave={() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 640) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        onClick={handleClick}
        aria-label={label ? `${at('guide.infoPrefix')}: ${label}` : at('guide.infoPrefix')}
        aria-expanded={open || mobileSheetOpen}
        aria-describedby={open ? popoverId : undefined}
        className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[26px] sm:min-w-[26px] -my-2 sm:my-0 items-center justify-center rounded-full text-[#475569] hover:text-[#C2410C] hover:bg-[#F47125]/10 dark:text-[#B8C5D8] dark:hover:text-[#FF9458] dark:hover:bg-[#F47125]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125] transition-colors cursor-pointer"
      >
        <Info className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>

      {/* Desktop popover */}
      {open && (
        <div
          id={popoverId}
          role="tooltip"
          className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 z-40 mb-2 w-72 rounded-xl border border-[#CBD5E1] bg-[#0F1A2C] px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-xl dark:border-[#3A4F73] dark:bg-[#09101D]"
        >
          {label && (
            <p className="mb-1 text-[11px] font-bold text-[#FF9458]">{label}</p>
          )}
          <p className="font-normal text-slate-100">{tip}</p>
        </div>
      )}

      {/* Mobile bottom sheet */}
      {mobileSheetOpen && (
        <div
          className="sm:hidden fixed inset-0 z-50 flex items-end justify-center bg-[#0F1A2C]/65 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl border-t border-[#CBD5E1] bg-white p-5 pb-7 shadow-2xl dark:border-[#2D4063] dark:bg-[#131E33]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F47125]/15 text-[#C2410C] dark:text-[#FF9458]">
                  <Info className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
                  {label || at('guide.infoPrefix')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label={at('common.close')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] hover:bg-slate-100 dark:text-[#B8C5D8] dark:hover:bg-[#1A2844] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#334155] dark:text-slate-200">
              {tip}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export interface AdminFieldLabelProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  tip?: string;
  hint?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

export const AdminFieldLabel: React.FC<AdminFieldLabelProps> = ({
  label,
  htmlFor,
  required = false,
  optional = false,
  tip,
  hint,
  rightSlot,
  className,
}) => {
  const { at } = useAdminLanguage();

  return (
    <div className={cn('mb-1.5 space-y-0.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <label
            htmlFor={htmlFor}
            className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100"
          >
            {label}
          </label>
          {required && (
            <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-[#DC2626]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C] dark:bg-rose-500/20 dark:text-rose-300">
              <span aria-hidden="true">*</span> {at('guide.requiredTag')}
            </span>
          )}
          {!required && optional && (
            <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8]">
              {at('guide.optionalTag')}
            </span>
          )}
          {tip && <InfoTipButton tip={tip} label={label} />}
        </div>
        {rightSlot}
      </div>
      {hint && (
        <p className="text-[11px] leading-snug text-[#475569] dark:text-[#B8C5D8]">
          {hint}
        </p>
      )}
    </div>
  );
};

export interface AdminFieldErrorProps {
  error?: string;
  className?: string;
}

export const AdminFieldError: React.FC<AdminFieldErrorProps> = ({ error, className }) => {
  if (!error) return null;
  return (
    <p
      role="alert"
      className={cn(
        'mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-rose-300',
        className,
      )}
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{error}</span>
    </p>
  );
};

export interface AdminFieldWrapperProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  tip?: string;
  hint?: string;
  error?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const AdminFieldWrapper: React.FC<AdminFieldWrapperProps> = ({
  label,
  htmlFor,
  required,
  optional,
  tip,
  hint,
  error,
  rightSlot,
  children,
  className,
}) => {
  return (
    <div className={cn('w-full', className)}>
      <AdminFieldLabel
        label={label}
        htmlFor={htmlFor}
        required={required}
        optional={optional}
        tip={tip}
        hint={hint}
        rightSlot={rightSlot}
      />
      {children}
      <AdminFieldError error={error} />
    </div>
  );
};
