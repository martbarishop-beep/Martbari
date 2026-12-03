import React, { useRef } from 'react';
import { Calendar, X } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { formatIsoDateTimeToDDMMYYYY } from '../../lib/format';
import { cn } from '../../lib/utils';

export interface AdminDateTimeInputProps {
  value: string; // YYYY-MM-DDTHH:mm
  onChange: (value: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  min?: string;
  max?: string;
  id?: string;
  'aria-label'?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

export const AdminDateTimeInput: React.FC<AdminDateTimeInputProps> = ({
  value,
  onChange,
  placeholder,
  allowClear = false,
  min,
  max,
  id,
  'aria-label': ariaLabel,
  className,
  disabled = false,
  required = false,
}) => {
  const { adminLang, at } = useAdminLanguage();
  const inputRef = useRef<HTMLInputElement>(null);

  const formattedDisplay = value ? formatIsoDateTimeToDDMMYYYY(value, adminLang) : '';
  const placeholderText = placeholder || (adminLang === 'bn' ? 'তারিখ ও সময় (DD/MM/YYYY hh:mm)' : 'DD/MM/YYYY hh:mm AM/PM');

  const openPicker = () => {
    if (disabled) return;
    const el = inputRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
    if (!el) return;
    el.focus();
    try {
      el.showPicker?.();
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className={cn(
        'relative flex h-10 w-full items-center rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1A2C] transition-colors',
        'focus-within:border-[#F47125] focus-within:ring-2 focus-within:ring-[#F47125]/20',
        'dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100',
        disabled && 'opacity-60 cursor-not-allowed',
        className,
      )}
    >
      <Calendar className="mr-2 h-3.5 w-3.5 shrink-0 text-[#475569] dark:text-[#B8C5D8] pointer-events-none" />

      <span
        className={cn(
          'flex-1 truncate tabular-nums select-none pointer-events-none',
          formattedDisplay
            ? 'font-medium text-[#0F1A2C] dark:text-slate-100'
            : 'text-[#64748B] dark:text-[#94A3B8]',
        )}
      >
        {formattedDisplay || placeholderText}
      </span>

      <input
        ref={inputRef}
        id={id}
        type="datetime-local"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        onClick={openPicker}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />

      {allowClear && value && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange('');
          }}
          aria-label={at('common.clear')}
          className="relative z-10 ml-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#475569] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-[#B8C5D8] dark:hover:bg-[#1A2844] dark:hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
