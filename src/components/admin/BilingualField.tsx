import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { cn } from '../../lib/utils';
import { InfoTipButton } from './AdminFieldHint';

export interface BilingualFieldProps {
  label: string;
  valueBn: string;
  valueEn: string;
  onChangeBn: (val: string) => void;
  onChangeEn: (val: string) => void;
  placeholderBn?: string;
  placeholderEn?: string;
  multiline?: boolean;
  isTextarea?: boolean;
  rows?: number;
  required?: boolean;
  optional?: boolean;
  maxLength?: number;
  helperText?: string;
  tip?: string;
  error?: string;
  className?: string;
}

export const BilingualField: React.FC<BilingualFieldProps> = ({
  label,
  valueBn,
  valueEn,
  onChangeBn,
  onChangeEn,
  placeholderBn,
  placeholderEn,
  multiline = false,
  isTextarea = false,
  rows = 3,
  required = false,
  optional = false,
  maxLength,
  helperText,
  tip,
  error,
  className,
}) => {
  const { at } = useAdminLanguage();
  const [activeTab, setActiveTab] = useState<'bn' | 'en'>('bn');

  const currentValue = activeTab === 'bn' ? valueBn : valueEn;
  const currentSetter = activeTab === 'bn' ? onChangeBn : onChangeEn;
  const currentPlaceholder = activeTab === 'bn' ? placeholderBn : placeholderEn;
  const isMulti = multiline || isTextarea;

  return (
    <div className={cn('w-full', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="text-xs font-bold text-[#0F1A2C] dark:text-slate-100">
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

        {/* BN / EN switcher tabs with clear completion dot */}
        <div
          role="tablist"
          aria-label={label}
          className="inline-flex rounded-[8px] border border-[#CBD5E1] bg-[#F1F5F9] p-0.5 dark:border-[#2D4063] dark:bg-[#0E1729]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bn'}
            onClick={() => setActiveTab('bn')}
            className={`rounded-[6px] px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              activeTab === 'bn'
                ? 'bg-[#C2410C] text-white shadow-sm dark:bg-[#F47125]'
                : 'text-[#334155] hover:text-[#0F1A2C] dark:text-[#B8C5D8] dark:hover:text-white'
            }`}
          >
            বাংলা (BN) {valueBn.trim() ? '✓' : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'en'}
            onClick={() => setActiveTab('en')}
            className={`rounded-[6px] px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              activeTab === 'en'
                ? 'bg-[#C2410C] text-white shadow-sm dark:bg-[#F47125]'
                : 'text-[#334155] hover:text-[#0F1A2C] dark:text-[#B8C5D8] dark:hover:text-white'
            }`}
          >
            English (EN) {valueEn.trim() ? '✓' : ''}
          </button>
        </div>
      </div>

      {/* Clear 1-line helper hint + active tab instruction */}
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-[#475569] dark:text-[#B8C5D8]">
          {helperText || (activeTab === 'bn' ? at('guide.bilingualWriteBn') : at('guide.bilingualWriteEn'))}
        </span>
        <span className="font-semibold text-[#C2410C] dark:text-[#FF9458]">
          {activeTab === 'bn' ? at('guide.tabCueBn') : at('guide.tabCueEn')}
        </span>
      </div>

      <div className="relative">
        {isMulti ? (
          <textarea
            rows={rows}
            value={currentValue}
            maxLength={maxLength}
            onChange={(e) => currentSetter(e.target.value)}
            placeholder={
              currentPlaceholder ??
              (activeTab === 'bn' ? at('guide.bilingualPlaceholderBn') : at('guide.bilingualPlaceholderEn'))
            }
            className={cn(
              'w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-xs text-[#0F1A2C] placeholder:text-[#64748B] focus:border-[#F47125] focus:outline-none focus:ring-2 focus:ring-[#F47125]/20 dark:bg-[#0E1729] dark:text-slate-100 dark:placeholder:text-[#94A3B8]',
              error
                ? 'border-[#DC2626] dark:border-rose-500'
                : 'border-[#CBD5E1] dark:border-[#2D4063]',
            )}
          />
        ) : (
          <input
            type="text"
            value={currentValue}
            maxLength={maxLength}
            onChange={(e) => currentSetter(e.target.value)}
            placeholder={
              currentPlaceholder ??
              (activeTab === 'bn' ? at('guide.bilingualPlaceholderBn') : at('guide.bilingualPlaceholderEn'))
            }
            className={cn(
              'h-10 w-full rounded-[10px] border bg-white px-3.5 text-xs text-[#0F1A2C] placeholder:text-[#64748B] focus:border-[#F47125] focus:outline-none focus:ring-2 focus:ring-[#F47125]/20 dark:bg-[#0E1729] dark:text-slate-100 dark:placeholder:text-[#94A3B8]',
              error
                ? 'border-[#DC2626] dark:border-rose-500'
                : 'border-[#CBD5E1] dark:border-[#2D4063]',
            )}
          />
        )}
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px]">
        {error ? (
          <span role="alert" className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </span>
        ) : (
          <span className="text-[#475569] dark:text-[#B8C5D8]">
            {activeTab === 'bn'
              ? valueEn.trim()
                ? at('guide.otherLangFilledEn')
                : at('guide.otherLangPendingEn')
              : valueBn.trim()
              ? at('guide.otherLangFilledBn')
              : at('guide.otherLangPendingBn')}
          </span>
        )}

        {maxLength && (
          <span className="font-mono text-[#475569] dark:text-[#B8C5D8] tabular-nums">
            {currentValue.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
};
