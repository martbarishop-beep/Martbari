import React, { useState } from 'react';
import { Languages, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { AdminFieldLabel, AdminFieldError } from './AdminFieldHint';
import { translateTextField } from '../../lib/translateService';
import { cn } from '../../lib/utils';

export interface AutoTranslateFieldProps {
  label: string;
  valueBn: string;
  valueEn: string;
  onChangeBn: (val: string) => void;
  onChangeEn: (val: string) => void;
  required?: boolean;
  optional?: boolean;
  tip?: string;
  whatToWrite?: string;
  example?: string;
  helperText?: string;
  multiline?: boolean;
  isTextarea?: boolean;
  rows?: number;
  placeholder?: string;
  placeholderBn?: string;
  placeholderEn?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export const AutoTranslateField: React.FC<AutoTranslateFieldProps> = ({
  label,
  valueBn,
  valueEn,
  onChangeBn,
  onChangeEn,
  required = false,
  optional = false,
  tip,
  whatToWrite,
  example,
  helperText,
  multiline = false,
  isTextarea = false,
  rows = 3,
  placeholder,
  placeholderBn,
  placeholderEn,
  error,
  disabled = false,
  className,
}) => {
  const { adminLang, at } = useAdminLanguage();
  const [showEditTranslation, setShowEditTranslation] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationNotice, setTranslationNotice] = useState<string | null>(null);

  const primaryValue = adminLang === 'bn' ? valueBn : valueEn;
  const secondaryValue = adminLang === 'bn' ? valueEn : valueBn;
  const isMulti = multiline || isTextarea;
  const activePlaceholder =
    placeholder ||
    (adminLang === 'bn' ? placeholderBn : placeholderEn) ||
    (adminLang === 'bn' ? 'এখানে লিখুন...' : 'Type here...');

  const handlePrimaryChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newVal = e.target.value;
    if (adminLang === 'bn') {
      onChangeBn(newVal);
    } else {
      onChangeEn(newVal);
    }
    setTranslationNotice(null);
  };

  const handleSecondaryChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newVal = e.target.value;
    if (adminLang === 'bn') {
      onChangeEn(newVal);
    } else {
      onChangeBn(newVal);
    }
  };

  const triggerAutoTranslate = async () => {
    const currentText = adminLang === 'bn' ? valueBn : valueEn;
    if (!currentText.trim()) return;

    setIsTranslating(true);
    setTranslationNotice(null);

    const targetLang = adminLang === 'bn' ? 'en' : 'bn';
    const result = await translateTextField(currentText, label, targetLang);

    setIsTranslating(false);

    if (result && result.translated) {
      if (adminLang === 'bn') {
        onChangeEn(result.translated);
      } else {
        onChangeBn(result.translated);
      }
      setTranslationNotice(at('guide.translationSuccess') || 'স্বয়ংক্রিয় অনুবাদ সফল হয়েছে।');
    } else {
      setTranslationNotice(at('guide.translationError') || 'অনুবাদ করা যায়নি, পরে অনুবাদ দেখুন/এডিট করুন থেকে ঠিক করতে পারবেন।');
    }
  };

  return (
    <div className={cn('w-full space-y-1.5', className)}>
      <AdminFieldLabel
        label={label}
        required={required}
        optional={optional}
        tip={tip || helperText}
        whatToWrite={whatToWrite}
        example={example}
        rightSlot={
          <button
            type="button"
            onClick={triggerAutoTranslate}
            disabled={disabled || isTranslating}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2410C] hover:underline dark:text-[#FF9458] cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3" />
            <span>{isTranslating ? (at('common.translating') || 'অনুবাদ হচ্ছে...') : (at('guide.autoTranslateBtn') || 'স্বয়ংক্রিয় অনুবাদ')}</span>
          </button>
        }
      />

      {isMulti ? (
        <textarea
          rows={rows}
          value={primaryValue}
          onChange={handlePrimaryChange}
          placeholder={activePlaceholder}
          disabled={disabled}
          className={cn(
            'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs text-[#0F1A2C] placeholder:text-[#94A3B8] transition-colors',
            'focus:border-[#F47125] focus:outline-none focus:ring-2 focus:ring-[#F47125]/20',
            'dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100 dark:placeholder:text-[#64748B]',
            error && 'border-rose-500 ring-rose-500/20',
          )}
        />
      ) : (
        <input
          type="text"
          value={primaryValue}
          onChange={handlePrimaryChange}
          placeholder={activePlaceholder}
          disabled={disabled}
          className={cn(
            'w-full h-10 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-xs text-[#0F1A2C] placeholder:text-[#94A3B8] transition-colors',
            'focus:border-[#F47125] focus:outline-none focus:ring-2 focus:ring-[#F47125]/20',
            'dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100 dark:placeholder:text-[#64748B]',
            error && 'border-rose-500 ring-rose-500/20',
          )}
        />
      )}

      <AdminFieldError error={error} />

      {/* Manual Translation / Override Section */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setShowEditTranslation((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] hover:text-[#C2410C] dark:text-[#B8C5D8] dark:hover:text-[#FF9458] cursor-pointer"
        >
          <Languages className="h-3 w-3" />
          <span>{at('guide.viewEditTranslation') || 'অনুবাদ দেখুন/এডিট করুন'}</span>
          {showEditTranslation ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {translationNotice && (
          <span className="text-[10px] font-medium text-[#C2410C] dark:text-[#FF9458]">
            {translationNotice}
          </span>
        )}
      </div>

      {showEditTranslation && (
        <div className="rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2 dark:border-[#2D4063] dark:bg-[#131E33]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#475569] dark:text-[#B8C5D8]">
              {adminLang === 'bn' ? 'English (স্বয়ংক্রিয় অনুবাদ বা কাস্টম এডিট)' : 'বাংলা (স্বয়ংক্রিয় অনুবাদ বা কাস্টম এডিট)'}
            </span>
          </div>
          {isMulti ? (
            <textarea
              rows={rows}
              value={secondaryValue}
              onChange={handleSecondaryChange}
              placeholder={adminLang === 'bn' ? 'English translation...' : 'বাংলা অনুবাদ...'}
              className="w-full rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F1A2C] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#F47125]"
            />
          ) : (
            <input
              type="text"
              value={secondaryValue}
              onChange={handleSecondaryChange}
              placeholder={adminLang === 'bn' ? 'English translation...' : 'বাংলা অনুবাদ...'}
              className="w-full h-9 rounded-[8px] border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1A2C] dark:border-[#2D4063] dark:bg-[#0E1729] dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#F47125]"
            />
          )}
        </div>
      )}
    </div>
  );
};
