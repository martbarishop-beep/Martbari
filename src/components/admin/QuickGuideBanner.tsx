import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';

export interface QuickGuideBannerProps {
  guideKey: string;
  title: string;
  subtitle?: string;
  steps: string[];
  className?: string;
}

function readDismissedState(storageKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(storageKey) === 'dismissed';
  } catch {
    return false;
  }
}

export const QuickGuideBanner: React.FC<QuickGuideBannerProps> = ({
  guideKey,
  title,
  subtitle,
  steps,
  className,
}) => {
  const { at } = useAdminLanguage();
  const storageKey = `martbari_guide_${guideKey}`;
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissedState(storageKey));

  const setPersistedDismissed = (next: boolean) => {
    setDismissed(next);
    try {
      if (next) {
        window.localStorage.setItem(storageKey, 'dismissed');
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Ignore storage errors
    }
  };

  if (dismissed) {
    return (
      <div className={cn('flex items-center justify-end', className)}>
        <button
          type="button"
          onClick={() => setPersistedDismissed(false)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#F47125]/35 bg-[#FFF7F2] px-3 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#FFEDD5] dark:border-[#F47125]/40 dark:bg-[#F47125]/12 dark:text-[#FF9458] dark:hover:bg-[#F47125]/20 cursor-pointer transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>{at('guide.showGuide')}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-[14px] border border-[#F47125]/35 bg-[#FFF8F3] p-4 dark:border-[#F47125]/35 dark:bg-[#192338]',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F47125]/15 text-[#C2410C] dark:bg-[#F47125]/25 dark:text-[#FF9458]">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#0F1A2C] dark:text-slate-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#334155] dark:text-[#B8C5D8]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPersistedDismissed(true)}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] dark:border-[#2D4063] dark:bg-[#131E33] dark:text-slate-200 dark:hover:bg-[#1A2844] cursor-pointer transition-colors shrink-0"
        >
          <ChevronUp className="h-3.5 w-3.5" />
          <span>{at('guide.hideGuide')}</span>
          <X className="h-3 w-3 opacity-70" />
        </button>
      </div>

      <ol
        className={cn(
          'mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2',
          steps.length === 6 ? 'lg:grid-cols-3' : 'lg:grid-cols-5',
        )}
      >
        {steps.map((step, idx) => (
          <li
            key={idx}
            className="flex items-start gap-2 rounded-[10px] border border-[#F47125]/20 bg-white px-3 py-2 text-xs font-medium text-[#0F1A2C] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C2410C] text-[11px] font-bold text-white dark:bg-[#F47125] tabular-nums">
              {idx + 1}
            </span>
            <span className="leading-snug">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};
