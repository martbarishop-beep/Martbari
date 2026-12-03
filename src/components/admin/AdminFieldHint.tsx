import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Info, Lightbulb, Sparkles, X } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';

export interface InfoTipButtonProps {
  label?: string;
  title?: string;
  whatToWrite?: string;
  example?: string;
  tip?: string;
  className?: string;
}

export const InfoTipButton: React.FC<InfoTipButtonProps> = ({
  label,
  title,
  whatToWrite,
  example,
  tip,
  className,
}) => {
  const { at } = useAdminLanguage();
  const [open, setOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 320 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const popWidth = Math.min(320, window.innerWidth - 24);

    // Center relative to button, clamp within viewport
    let left = rect.left + rect.width / 2 - popWidth / 2;
    if (left + popWidth > window.innerWidth - 12) {
      left = window.innerWidth - popWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    // Default below button, flip above if near bottom
    let top = rect.bottom + 8;
    const estimatedHeight = 180;
    if (top + estimatedHeight > window.innerHeight - 12) {
      top = rect.top - estimatedHeight - 8;
    }

    setCoords({ top: Math.max(12, top), left, width: popWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => setOpen(false);
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node) &&
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);

    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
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

  const displayTitle = title || label || at('guide.infoPrefix');
  const displayContent = whatToWrite || tip || label || '';

  return (
    <div ref={containerRef} className={cn('relative inline-flex items-center', className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        aria-label={`${at('guide.infoPrefix')}: ${displayTitle}`}
        aria-expanded={open || mobileSheetOpen}
        aria-describedby={open ? popoverId : undefined}
        className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[26px] sm:min-w-[26px] -my-2 sm:my-0 items-center justify-center rounded-full text-[#475569] hover:text-[#C2410C] hover:bg-[#F47125]/10 dark:text-[#B8C5D8] dark:hover:text-[#FF9458] dark:hover:bg-[#F47125]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125] transition-colors cursor-pointer"
      >
        <Info className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>

      {/* Desktop fixed popover with viewport collision safety */}
      {open && (
        <div
          ref={popoverRef}
          id={popoverId}
          role="tooltip"
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            maxHeight: '60vh',
          }}
          className="hidden sm:block z-50 rounded-xl border border-[#CBD5E1] bg-[#0F1A2C] px-3.5 py-3 text-xs leading-relaxed text-white shadow-2xl dark:border-[#3A4F73] dark:bg-[#09101D] overflow-y-auto"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#FF9458]/20 text-[#FF9458] shrink-0">
              <Sparkles className="h-3 w-3" />
            </span>
            <p className="text-xs font-bold text-[#FF9458] truncate">{displayTitle}</p>
          </div>

          {displayContent && (
            <div className="mb-2 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {at('guide.whatToWrite') || 'কী লিখবেন'}
              </p>
              <p className="font-normal text-slate-100 break-words whitespace-pre-line">{displayContent}</p>
            </div>
          )}

          {example && (
            <div className="mt-2 rounded-lg bg-white/10 px-2.5 py-2 text-[11px] text-slate-200 dark:bg-slate-800/80 break-words">
              <span className="font-bold text-[#FF9458]">{at('guide.exampleLabel') || 'উদাহরণ'}:</span>{' '}
              <span className="italic">{example}</span>
            </div>
          )}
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
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F47125]/15 text-[#C2410C] dark:text-[#FF9458]">
                  <Lightbulb className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
                  {displayTitle}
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

            {displayContent && (
              <div className="mb-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C] dark:text-[#FF9458]">
                  {at('guide.whatToWrite') || 'কী লিখবেন'}
                </p>
                <p className="text-sm leading-relaxed text-[#334155] dark:text-slate-200 whitespace-pre-line">
                  {displayContent}
                </p>
              </div>
            )}

            {example && (
              <div className="rounded-xl border border-[#F47125]/30 bg-[#FFF8F3] p-3 text-xs text-[#0F1A2C] dark:border-[#F47125]/30 dark:bg-[#192338] dark:text-slate-100">
                <span className="font-bold text-[#C2410C] dark:text-[#FF9458]">
                  {at('guide.exampleLabel') || 'উদাহরণ'}:
                </span>{' '}
                <span className="italic">{example}</span>
              </div>
            )}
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
  whatToWrite?: string;
  example?: string;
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
  whatToWrite,
  example,
  hint,
  rightSlot,
  className,
}) => {
  const { at } = useAdminLanguage();
  const effectiveTip = whatToWrite || tip || hint;

  return (
    <div
      className={cn(
        'mb-1.5 flex items-center justify-between gap-1.5 min-h-[28px] flex-nowrap',
        className,
      )}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-nowrap flex-1">
        <label
          htmlFor={htmlFor}
          className="text-[13px] font-bold text-[#0F1A2C] dark:text-slate-100 select-none whitespace-nowrap overflow-hidden text-ellipsis min-w-0 flex-1"
          title={label}
        >
          {label}
        </label>
        {required && (
          <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-[#DC2626]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C] dark:bg-rose-500/20 dark:text-rose-300 shrink-0 whitespace-nowrap">
            <span aria-hidden="true">*</span> {at('guide.requiredTag')}
          </span>
        )}
        {!required && optional && (
          <span className="inline-flex items-center rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-[#1A2844] dark:text-[#B8C5D8] shrink-0 whitespace-nowrap">
            {at('guide.optionalTag')}
          </span>
        )}
        {effectiveTip && (
          <span className="shrink-0">
            <InfoTipButton
              title={label}
              whatToWrite={effectiveTip}
              example={example}
              tip={effectiveTip}
            />
          </span>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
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
  whatToWrite?: string;
  example?: string;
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
  whatToWrite,
  example,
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
        whatToWrite={whatToWrite}
        example={example}
        hint={hint}
        rightSlot={rightSlot}
      />
      {children}
      <AdminFieldError error={error} />
    </div>
  );
};
