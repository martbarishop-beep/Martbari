import type { SupportedLanguage } from '../config/constants';
import { getCurrentLanguage } from './bilingual';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

export function toLatinDigits(input: string | number): string {
  return String(input).replace(/[০-৯]/g, (ch) => {
    const idx = BANGLA_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Phone numbers and order numbers always remain in Latin digits regardless of UI language.
 */
export function keepLatinDigits(value: string | null | undefined): string {
  if (!value) return '';
  return toLatinDigits(value);
}

export function formatNumber(value: number, lang?: SupportedLanguage): string {
  const activeLang = lang ?? getCurrentLanguage();
  const safeValue = Number.isFinite(value) ? value : 0;
  const formatted = new Intl.NumberFormat(activeLang === 'bn' ? 'en-IN' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(safeValue));

  const numberStyle = typeof window !== 'undefined' ? localStorage.getItem('martbari_number_style') : 'bn';
  const useBanglaDigits = activeLang === 'bn' && numberStyle !== 'en';

  return useBanglaDigits ? toBanglaDigits(formatted) : formatted;
}

export function formatPrice(amount: number, lang?: SupportedLanguage): string {
  const activeLang = lang ?? getCurrentLanguage();
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.abs(safeAmount % 1) > 0.001;

  const formatted = new Intl.NumberFormat(activeLang === 'bn' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(safeAmount);

  const numberStyle = typeof window !== 'undefined' ? localStorage.getItem('martbari_number_style') : 'bn';
  const useBanglaDigits = activeLang === 'bn' && numberStyle !== 'en';

  return `৳${useBanglaDigits ? toBanglaDigits(formatted) : formatted}`;
}

export const ADMIN_TIMEZONE = 'Asia/Dhaka';

function shouldUseBanglaDigits(lang: SupportedLanguage): boolean {
  const numberStyle = typeof window !== 'undefined' ? localStorage.getItem('martbari_number_style') : 'bn';
  return lang === 'bn' && numberStyle !== 'en';
}

function toValidDate(input: string | Date | null | undefined): Date | null {
  if (!input) return null;
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getDhakaParts(date: Date): {
  day: string;
  month: string;
  year: string;
  hour12: string;
  minute: string;
  dayPeriod: string;
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ADMIN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);

  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  return {
    day: pick('day'),
    month: pick('month'),
    year: pick('year'),
    hour12: pick('hour'),
    minute: pick('minute'),
    dayPeriod: pick('dayPeriod').toUpperCase(),
  };
}

/**
 * Unified Admin numeric date formatter: always DD/MM/YYYY (Asia/Dhaka).
 * Example: EN "03/12/2026" | BN "০৩/১২/২০২৬"
 */
export function formatAdminNumericDate(
  input: string | Date | null | undefined,
  lang: SupportedLanguage = 'bn',
  includeTime = false,
): string {
  const date = toValidDate(input);
  if (!date) return '';

  const p = getDhakaParts(date);
  const datePart = `${p.day}/${p.month}/${p.year}`;
  const full = includeTime && p.hour12 && p.minute
    ? `${datePart}, ${p.hour12}:${p.minute} ${p.dayPeriod}`
    : datePart;

  return shouldUseBanglaDigits(lang) ? toBanglaDigits(full) : full;
}

/**
 * Day-first named month formatter for Admin charts / long dates (Asia/Dhaka).
 * Example: EN "3 Dec 2026" | BN "৩ ডিসেম্বর ২০২৬"
 */
export function formatAdminNamedDate(
  input: string | Date | null | undefined,
  lang: SupportedLanguage = 'bn',
  includeYear = true,
): string {
  const date = toValidDate(input);
  if (!date) return '';

  const formatted = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    timeZone: ADMIN_TIMEZONE,
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(date);

  return lang === 'bn' && !shouldUseBanglaDigits(lang) ? toLatinDigits(formatted) : formatted;
}

/**
 * Short day+month label for Admin charts (day first: "3 Dec" / "৩ ডিসে").
 */
export function formatAdminShortDayMonth(
  input: string | Date | null | undefined,
  lang: SupportedLanguage = 'bn',
): string {
  return formatAdminNamedDate(input, lang, false);
}

/**
 * Converts a YYYY-MM-DD ISO date string (e.g. from <input type="date">) directly
 * to DD/MM/YYYY without timezone shifting.
 */
export function formatIsoDateToDDMMYYYY(
  isoDate: string | null | undefined,
  lang: SupportedLanguage = 'bn',
): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return formatAdminNumericDate(isoDate, lang, false);
  const formatted = `${match[3]}/${match[2]}/${match[1]}`;
  return shouldUseBanglaDigits(lang) ? toBanglaDigits(formatted) : formatted;
}

/**
 * Converts a YYYY-MM-DDTHH:mm string (e.g. from <input type="datetime-local">)
 * to DD/MM/YYYY, hh:mm AM/PM for clear preview.
 */
export function formatIsoDateTimeToDDMMYYYY(
  isoLocal: string | null | undefined,
  lang: SupportedLanguage = 'bn',
): string {
  if (!isoLocal) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(isoLocal.trim());
  if (!match) return formatAdminNumericDate(isoLocal, lang, true);
  const h24 = Number(match[4]);
  const min = match[5];
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  const formatted = `${match[3]}/${match[2]}/${match[1]}, ${h12}:${min} ${period}`;
  return shouldUseBanglaDigits(lang) ? toBanglaDigits(formatted) : formatted;
}

export function formatDate(
  input: string | Date | null | undefined,
  lang?: SupportedLanguage,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!input) return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';

  const activeLang = lang ?? getCurrentLanguage();
  if (!options) {
    return formatAdminNumericDate(date, activeLang, false);
  }

  return new Intl.DateTimeFormat(activeLang === 'bn' ? 'bn-BD' : 'en-GB', {
    timeZone: ADMIN_TIMEZONE,
    ...options,
  }).format(date);
}
