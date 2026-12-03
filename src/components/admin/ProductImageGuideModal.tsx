import React, { useEffect, useId, useState } from 'react';
import {
  CheckCircle2,
  FileImage,
  HardDrive,
  Image as ImageIcon,
  Info,
  Maximize2,
  Square,
  X,
} from 'lucide-react';
import { useAdminLanguage } from '../../context/AdminLanguageContext';
import { acquireBodyScrollLock } from '../../lib/scrollLock';
import { cn } from '../../lib/utils';

export interface ProductImageGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProductImageGuideModal: React.FC<ProductImageGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { adminLang, at } = useAdminLanguage();
  const isBn = adminLang === 'bn';
  const titleId = useId();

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

  const specs = [
    {
      icon: Maximize2,
      label: isBn ? 'ডাইমেনশন ও রেজুলেশন' : 'Dimensions & Resolution',
      value: isBn ? '১০০০ × ১০০০ – ১২০০ × ১২০০ px' : '1000 × 1000 – 1200 × 1200 px',
      sub: isBn
        ? 'ন্যূনতম ৮০০ × ৮০০ px (২২০% হোভার জুমের জন্য); ১২০০ px-এর বেশি প্রস্থ হলে স্বয়ংক্রিয়ভাবে রিসাইজ হবে।'
        : 'Minimum 800 × 800 px for crisp 220% hover zoom; widths over 1200 px auto-resize proportionally.',
    },
    {
      icon: Square,
      label: isBn ? 'অ্যাসপেক্ট রেশিও (অনুপাত)' : 'Aspect Ratio',
      value: isBn ? '১ : ১ (বর্গাকার / Square)' : '1 : 1 (Square)',
      sub: isBn
        ? 'Product Card, Product Details গ্যালারি, থাম্বনেইল ও কার্ট—সব জায়গায় ১:১ ফ্রেমে (object-cover) দেখায়।'
        : 'Matches Product Card, Details Gallery, Thumbnails & Cart (aspect-square, object-cover) without cropping.',
    },
    {
      icon: FileImage,
      label: isBn ? 'সাপোর্টেড ফাইল ফরম্যাট' : 'Supported File Formats',
      value: 'WebP, PNG, JPG, AVIF, GIF, SVG',
      sub: isBn
        ? 'সিস্টেম ব্রাউজারেই স্বয়ংক্রিয়ভাবে WebP ফরম্যাটে (~২৫০ KB টার্গেট) অপ্টিমাইজ করে আপলোড করে।'
        : 'Automatically converted & compressed to fast WebP (~250 KB target) in the browser before upload.',
    },
    {
      icon: HardDrive,
      label: isBn ? 'সর্বোচ্চ ফাইল সাইজ ও লিমিট' : 'Max File Size & Upload Limit',
      value: isBn ? 'প্রতি ছবি সর্বোচ্চ ২৫ MB' : 'Up to 25 MB per file',
      sub: isBn
        ? 'মূল গ্যালারিতে সর্বোচ্চ ২০টি ছবি এবং প্রতিটি ভ্যারিয়েন্টে সর্বোচ্চ ১৫টি ছবি আপলোড করা যাবে।'
        : 'Upload up to 20 images in the main product gallery and up to 15 images per variant.',
    },
  ];

  const tips = isBn
    ? [
        'প্রথম ছবিটি মূল ছবি হিসেবে Product Card, সার্চ ও চেকআউটে দেখাবে; দ্বিতীয় ছবিটি ডেস্কটপ কার্ডে হোভার প্রিভিউ হিসেবে কাজ করবে।',
        'ছবি আপলোডের পর থাম্বনেইল টেনে (Drag) বা তীর বাটন ব্যবহার করে যেকোনো সময় ক্রম পরিবর্তন ও প্রধান ছবি নির্বাচন করতে পারবেন।',
        'পণ্যটি ফ্রেমের মাঝখানে রাখুন এবং চারপাশে ৮–১০% খালি জায়গা রাখুন, যাতে কার্ডের কোণা বা কিনারায় পণ্যের অংশ কেটে না যায়।',
        '৮০০ × ৮০০ px-এর চেয়ে ছোট বা ঝাপসা ছবি এড়িয়ে চলুন, যাতে Product Details পেজের ২২০% হোভার জুমেও ছবি স্পষ্ট থাকে।',
      ]
    : [
        'The 1st image acts as the Main Photo across Product Cards, Search & Checkout; the 2nd image serves as the desktop card hover preview.',
        'Drag thumbnails or use the arrow buttons anytime to reorder photos or set any image as the main display photo.',
        'Keep the product centered with ~8–10% breathing margin and a clean background so edges are never clipped inside square frames.',
        'Avoid low-resolution images under 800 × 800 px so the Product Details 220% desktop hover zoom stays sharp and clear.',
      ];

  const placements = [
    {
      title: isBn ? 'প্রোডাক্ট কার্ড' : 'Product Card',
      spec: '1:1 • 320–480 px',
    },
    {
      title: isBn ? 'ডিটেইলস গ্যালারি' : 'Details Gallery',
      spec: '1:1 • 800 px + 220% Zoom',
    },
    {
      title: isBn ? 'থাম্বনেইল ও কার্ট' : 'Thumbnails & Cart',
      spec: '1:1 • 64 px Square',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex h-[100dvh] items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="fixed inset-0 bg-[#0F1A2C]/65 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl dark:border-[#2D4063] dark:bg-[#131E33] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 dark:border-[#23334F]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F47125]/12 text-[#C2410C] dark:bg-[#F47125]/20 dark:text-[#FF9458]">
              <ImageIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-base sm:text-lg font-bold text-[#0F1A2C] dark:text-slate-100"
              >
                {isBn ? 'পণ্যের ছবি আপলোড নির্দেশিকা' : 'Product Image Upload Guidelines'}
              </h2>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#B8C5D8]">
                {isBn
                  ? 'Product Card, Product Details এবং গ্যালারিতে নিখুঁতভাবে ফিট করার জন্য নির্ধারিত মাপ ও ফরম্যাট।'
                  : 'Verified dimensions and formats tailored for MartBari Product Cards, Details Gallery & Zoom.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={at('common.close')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#475569] hover:bg-slate-100 hover:text-[#0F1A2C] dark:text-[#B8C5D8] dark:hover:bg-[#1A2844] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="admin-scrollbar max-h-[76dvh] space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:py-5">
          {/* Visual 1:1 Frame Fit Summary */}
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-[#F47125]/30 bg-[#FFF8F3] p-3.5 sm:p-4 dark:border-[#F47125]/30 dark:bg-[#0E1729]">
            <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#F47125] bg-white text-center shadow-xs dark:bg-[#131E33]">
              <span className="text-sm font-extrabold text-[#C2410C] dark:text-[#FF9458] tabular-nums">
                1 : 1
              </span>
              <span className="text-[10px] font-bold text-[#475569] dark:text-[#B8C5D8]">
                1200×1200
              </span>
            </div>

            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-[#FF9458]">
                {isBn ? 'ওয়েবসাইট লেআউট অনুযায়ী সেরা পছন্দ' : 'Best Fit for Storefront Layout'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-slate-200">
                {isBn
                  ? 'স্টোরের প্রতিটি প্রোডাক্ট কার্ড, ডিটেইলস গ্যালারি, থাম্বনেইল ও কার্টে বর্গাকার (১:১) ফ্রেম ব্যবহার করা হয়েছে। তাই ১০০০×১০০০ px বা ১২০০×১২০০ px বর্গাকার ছবি দিলে কোনো অংশ না কেটেই ঝকঝকে দেখাবে।'
                  : 'All storefront cards, product galleries, thumbnails, and cart previews use a 1:1 square frame. Uploading 1000×1000 px or 1200×1200 px square photos prevents edge cropping and keeps hover zoom sharp.'}
              </p>

              <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-1.5">
                {placements.map((item) => (
                  <span
                    key={item.title}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F1A2C] dark:border-[#2D4063] dark:bg-[#131E33] dark:text-slate-200"
                  >
                    <span className="text-[#475569] dark:text-[#B8C5D8]">{item.title}:</span>
                    <span className="font-mono text-[#C2410C] dark:text-[#FF9458]">{item.spec}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Core Specification Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {specs.map(({ icon: Icon, label, value, sub }) => (
              <div
                key={label}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#2D4063] dark:bg-[#0E1729]"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#17263E]/8 text-[#17263E] dark:bg-white/10 dark:text-slate-200">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#475569] dark:text-[#B8C5D8]">
                    {label}
                  </span>
                </div>
                <p className="mt-2 text-sm font-extrabold text-[#0F1A2C] dark:text-slate-100 tabular-nums">
                  {value}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#B8C5D8]">
                  {sub}
                </p>
              </div>
            ))}
          </div>

          {/* Best Practices Checklist */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 sm:p-4 dark:border-[#2D4063] dark:bg-[#0E1729]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F1A2C] dark:text-slate-100">
              {isBn ? 'গ্যালারি ও ছবির মান ঠিক রাখার টিপস' : 'Gallery & Quality Checklist'}
            </p>
            <ul className="mt-2.5 space-y-2">
              {tips.map((tipText, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#334155] dark:text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{tipText}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 dark:border-[#23334F] dark:bg-[#0E1729]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F47125] px-5 py-2 text-xs font-bold text-white hover:bg-[#D95F18] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125] focus-visible:ring-offset-2 transition-colors cursor-pointer"
          >
            {isBn ? 'বুঝেছি' : 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ProductImageGuideButton: React.FC<{ className?: string }> = ({ className }) => {
  const { adminLang, at } = useAdminLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const label =
    adminLang === 'bn'
      ? 'পণ্যের ছবি আপলোড নির্দেশিকা'
      : 'Product Image Upload Guidelines';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`${at('guide.infoPrefix')}: ${label}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={label}
        className={cn(
          'inline-flex min-h-[44px] min-w-[44px] sm:min-h-[26px] sm:min-w-[26px] -my-2 sm:my-0 items-center justify-center rounded-full text-[#475569] hover:text-[#C2410C] hover:bg-[#F47125]/10 dark:text-[#B8C5D8] dark:hover:text-[#FF9458] dark:hover:bg-[#F47125]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F47125] transition-colors cursor-pointer',
          className,
        )}
      >
        <Info className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>

      <ProductImageGuideModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
};
