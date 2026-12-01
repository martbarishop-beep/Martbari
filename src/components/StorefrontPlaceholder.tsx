import React from 'react';
import { Image as ImageIcon, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { theme } from '../config/theme';
import { cn } from '../lib/utils';

export const NeutralImagePlaceholder: React.FC<{
  className?: string;
  iconSizeClassName?: string;
  note?: string;
}> = ({ className, iconSizeClassName = 'h-7 w-7', note }) => (
  <div
    aria-hidden={!note}
    className={cn(
      'flex flex-col items-center justify-center gap-2 bg-[#ECEFF4] text-[#94A3B8] select-none',
      className,
    )}
  >
    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/75 text-[#94A3B8]">
      <ImageIcon className={iconSizeClassName} aria-hidden="true" />
    </span>
    {note && (
      <span className="px-3 text-center text-[11px] font-medium text-[#64748B]">
        {note}
      </span>
    )}
  </div>
);

export const HeroPlaceholderFrame: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div
      aria-disabled="true"
      className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#ECEFF4] px-6 text-center select-none pointer-events-none"
    >
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 text-[#94A3B8] shadow-xs">
        <ImageIcon className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="flex w-full max-w-xs flex-col items-center gap-2">
        <div className="h-3.5 w-3/4 rounded-full bg-[#DCE2EC]" />
        <div className="h-2.5 w-1/2 rounded-full bg-[#DCE2EC]/80" />
      </div>
      <p className="text-xs font-medium text-[#64748B]">{t('home.placeholderHeroNote')}</p>
    </div>
  );
};

export const CategoryPlaceholderCard: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div
      aria-disabled="true"
      style={{ borderRadius: theme.radii.card }}
      className="flex flex-col items-center border border-[#17263E]/10 bg-white p-2.5 sm:p-4 text-center select-none pointer-events-none"
    >
      <div className="aspect-square w-full overflow-hidden rounded-[12px] bg-[#EEF1F5] flex items-center justify-center text-[#94A3B8]">
        <ImageIcon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
      </div>
      <div className="mt-2.5 sm:mt-3 w-full space-y-1.5 flex flex-col items-center">
        <div className="h-3 w-3/4 rounded bg-[#E2E8F0]" />
        <p className="text-[10px] font-medium text-[#94A3B8] line-clamp-1">
          {t('home.placeholderAddContent')}
        </p>
      </div>
    </div>
  );
};

export const ProductPlaceholderCard: React.FC = () => {
  const { t } = useTranslation();
  return (
    <article
      aria-disabled="true"
      style={{ borderRadius: theme.radii.card }}
      className="flex h-full min-w-0 flex-col border border-[#17263E]/10 bg-white p-3 sm:p-4 select-none pointer-events-none"
    >
      <div className="aspect-square w-full overflow-hidden rounded-[12px] bg-[#EEF1F5] flex items-center justify-center text-[#94A3B8]">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/80 text-[#94A3B8]">
          <ImageIcon className="h-6 w-6" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-3 flex flex-1 flex-col min-w-0">
        <div className="h-2.5 w-16 rounded bg-[#E2E8F0]" />
        <div className="mt-2 space-y-1.5 min-h-[2.85rem]">
          <div className="h-3.5 w-11/12 rounded bg-[#E2E8F0]" />
          <div className="h-3.5 w-2/3 rounded bg-[#E2E8F0]" />
        </div>
        <p className="mt-1 text-[11px] font-medium text-[#64748B] truncate">
          {t('home.placeholderAddContent')}
        </p>

        <div className="mt-auto pt-3 flex flex-col gap-2.5">
          <div className="h-5 w-20 rounded bg-[#E2E8F0]" />
          <div className="flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2">
            <div className="h-3 w-20 rounded bg-[#CBD5E1]" />
          </div>
        </div>
      </div>
    </article>
  );
};

export const PromoCampaignPlaceholderCard: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div
      aria-disabled="true"
      style={{ boxShadow: theme.shadows.card }}
      className="grid grid-cols-1 items-center gap-5 overflow-hidden rounded-[16px] border border-[#17263E]/10 bg-white p-4 md:grid-cols-12 md:gap-8 md:p-7 select-none pointer-events-none"
    >
      <div className="md:col-span-5 overflow-hidden rounded-[12px] bg-[#EEF1F5] aspect-[16/10] flex items-center justify-center text-[#94A3B8]">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/80 text-[#94A3B8]">
          <ImageIcon className="h-7 w-7" aria-hidden="true" />
        </span>
      </div>

      <div className="md:col-span-7 flex flex-col items-start min-w-0">
        <p className="text-xs font-bold tracking-wide text-[#94A3B8]">
          {t('home.promoEyebrow')}
        </p>
        <div className="mt-2.5 w-full max-w-md space-y-2">
          <div className="h-6 w-4/5 rounded bg-[#E2E8F0]" />
          <div className="h-3.5 w-full rounded bg-[#E2E8F0]/80" />
          <div className="h-3.5 w-3/4 rounded bg-[#E2E8F0]/80" />
        </div>
        <p className="mt-3 text-xs font-medium text-[#64748B]">
          {t('home.placeholderAddContent')}
        </p>
        <div className="mt-4 inline-flex min-h-[44px] w-40 items-center justify-center rounded-[12px] bg-[#E2E8F0]/80 px-6">
          <div className="h-3 w-20 rounded bg-[#CBD5E1]" />
        </div>
      </div>
    </div>
  );
};

export const ReviewPlaceholderCard: React.FC<{ hideOnMobile?: boolean }> = ({ hideOnMobile }) => {
  const { t } = useTranslation();
  return (
    <div
      aria-disabled="true"
      style={{
        borderRadius: theme.radii.card,
        boxShadow: theme.shadows.card,
      }}
      className={cn(
        'flex flex-col border border-[#17263E]/10 bg-white p-4 select-none pointer-events-none',
        hideOnMobile && 'hidden md:flex',
      )}
    >
      <div className="flex items-center gap-1 text-[#CBD5E1]">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="h-4 w-4" aria-hidden="true" />
        ))}
      </div>

      <div className="mt-3 flex-1 space-y-2">
        <div className="h-3.5 w-full rounded bg-[#E2E8F0]" />
        <div className="h-3.5 w-4/5 rounded bg-[#E2E8F0]" />
        <p className="pt-1 text-xs font-medium text-[#64748B]">
          {t('home.placeholderReviewNote')}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#17263E]/8 pt-3">
        <div className="h-3 w-24 rounded bg-[#E2E8F0]" />
        <div className="h-3 w-16 rounded bg-[#E2E8F0]" />
      </div>
    </div>
  );
};
