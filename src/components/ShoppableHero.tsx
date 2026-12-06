import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Lightbulb,
  Package,
  Pause,
  Play,
  Smartphone,
  Watch,
  Zap,
} from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { HERO_BANNER_IMAGES, type DemoCategoryKey } from '../config/demoImages';
import { theme } from '../config/theme';
import { useLanguage } from '../hooks/useLanguage';
import { buildResponsiveHeroSources, getOptimalPreloadSrc } from '../lib/heroImages';
import { isProductSaleActive } from '../lib/pricing';
import { cn } from '../lib/utils';
import type { ProductReviewStats, StorefrontProduct } from './QuickViewModal';
import { HeroPlaceholderFrame } from './StorefrontPlaceholder';

export interface ShoppableHeroSlide {
  id: string;
  imageUrl: string;
  labelBn: string;
  labelEn: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  priceBadgeBn: string;
  priceBadgeEn: string;
  primaryCtaBn: string;
  primaryCtaEn: string;
  secondaryCtaBn: string;
  secondaryCtaEn: string;
  linkUrl: string;
  secondaryLinkUrl: string;
  categoryKey: DemoCategoryKey;
  overlayVariant?: 'full' | 'compact' | 'none';
  product?: StorefrontProduct | null;
  reviewStats?: ProductReviewStats | null;
}

interface ShoppableHeroProps {
  slides: ShoppableHeroSlide[];
  storeDisplayName: string;
  prefersReducedMotion: boolean;
}

function getHeroFallbackIcon(categoryKey: DemoCategoryKey) {
  switch (categoryKey) {
    case 'smart-watches':
      return Watch;
    case 'headphones':
    case 'earbuds':
      return Headphones;
    case 'lighting':
      return Lightbulb;
    case 'home-appliances':
      return Zap;
    case 'mobile-accessories':
      return Smartphone;
    default:
      return Package;
  }
}

interface SlimCoverMediaProps {
  src: string;
  alt: string;
  eager: boolean;
  isActive: boolean;
  categoryKey: DemoCategoryKey;
  canSkipOnError?: boolean;
  onImageReady?: () => void;
  onSlideError?: () => void;
}

const SlimCoverMedia: React.FC<SlimCoverMediaProps> = ({
  src,
  alt,
  eager,
  isActive,
  categoryKey,
  canSkipOnError = false,
  onImageReady,
  onSlideError,
}) => {
  const [hasError, setHasError] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const fallbackSrc = HERO_BANNER_IMAGES[categoryKey] || '';
  const effectiveSrc = !src || src.startsWith('/src/') || useFallback ? fallbackSrc : src;

  const sources = useMemo(() => buildResponsiveHeroSources(effectiveSrc), [effectiveSrc]);
  const FallbackIcon = getHeroFallbackIcon(categoryKey);

  useEffect(() => {
    setHasError(false);
    setUseFallback(false);
    setIsLoaded(false);
  }, [src]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
      onImageReady?.();
    }
  }, [effectiveSrc, onImageReady]);

  if (!effectiveSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C2E4B] to-[#0F1A2C]"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#FF9D5C]">
          <FallbackIcon className="h-8 w-8" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 h-full w-full overflow-hidden bg-[#132138]">
      {!isLoaded && (
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(circle at 60% 45%, rgba(244, 113, 37, 0.2) 0%, rgba(28, 46, 75, 0.94) 62%, #101C30 100%)',
          }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}

      <picture className="relative z-10 block h-full w-full">
        {sources.avifSrcSet && (
          <source type="image/avif" srcSet={sources.avifSrcSet} sizes={sources.sizes} />
        )}
        {sources.webpSrcSet && (
          <source type="image/webp" srcSet={sources.webpSrcSet} sizes={sources.sizes} />
        )}
        <img
          ref={imgRef}
          src={sources.src}
          srcSet={sources.webpSrcSet}
          sizes={sources.sizes}
          alt={alt}
          width={1280}
          height={400}
          loading={eager ? 'eager' : 'lazy'}
          decoding={eager ? 'sync' : 'async'}
          fetchPriority={eager ? 'high' : 'low'}
          referrerPolicy="no-referrer"
          onLoad={() => {
            setIsLoaded(true);
            onImageReady?.();
          }}
          onError={() => {
            if (canSkipOnError && onSlideError) {
              onSlideError();
              onImageReady?.();
              return;
            }
            if (!useFallback && fallbackSrc && effectiveSrc !== fallbackSrc) {
              setUseFallback(true);
              setIsLoaded(false);
            } else {
              setHasError(true);
              onImageReady?.();
            }
          }}
          className={cn(
            'h-full w-full object-cover object-center transition-opacity duration-300',
            eager || isActive || isLoaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      </picture>
    </div>
  );
};

export const ShoppableHero: React.FC<ShoppableHeroProps> = ({
  slides,
  storeDisplayName,
  prefersReducedMotion,
}) => {
  const { t } = useTranslation();
  const { lang, localizedPath, tField, formatPrice } = useLanguage();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isHeroInView, setIsHeroInView] = useState(true);
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );
  const [failedSlideIds, setFailedSlideIds] = useState<string[]>([]);
  const [firstSlideReady, setFirstSlideReady] = useState(slides.length === 0);
  const [unlockedSlides, setUnlockedSlides] = useState<number[]>([0]);

  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const isHorizontalSwipeRef = useRef(false);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  const slidesSignature = useMemo(
    () => slides.map((s) => `${s.id}:${s.imageUrl}`).join('|'),
    [slides],
  );

  const visibleSlides = useMemo(() => {
    const withImage = slides.filter((s) => {
      const hasSrc = Boolean((s.imageUrl || s.product?.image_url || '').trim());
      return hasSrc && !failedSlideIds.includes(s.id);
    });
    if (withImage.length > 0) return withImage;
    return slides;
  }, [slides, failedSlideIds]);

  // Re-initialize slider cleanly whenever banner count, order, or URLs change
  useEffect(() => {
    setFailedSlideIds([]);
    setActiveIndex(0);
    setUnlockedSlides([0]);
    setFirstSlideReady(slides.length === 0);
    setIsHovered(false);
    setIsKeyboardFocused(false);
    setIsTouching(false);

    if (import.meta.env.DEV && slides.length > 0) {
      const ids = new Set(slides.map((s) => s.id));
      if (ids.size !== slides.length) {
        console.warn('[ShoppableHero] Duplicate banner slide IDs detected:', slides.length, ids.size);
      }
    }
  }, [slidesSignature, slides.length]);

  const firstSlide = visibleSlides[0] ?? null;
  const firstPreloadSources = useMemo(() => {
    const raw = firstSlide?.imageUrl || firstSlide?.product?.image_url;
    const safeUrl =
      raw && !raw.startsWith('/src/')
        ? raw
        : firstSlide
        ? HERO_BANNER_IMAGES[firstSlide.categoryKey] || ''
        : '';
    return safeUrl ? buildResponsiveHeroSources(safeUrl) : null;
  }, [firstSlide]);

  useEffect(() => {
    if (activeIndex >= visibleSlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, visibleSlides.length]);

  useEffect(() => {
    if (firstSlideReady || visibleSlides.length <= 1) return;
    const timer = window.setTimeout(() => setFirstSlideReady(true), 600);
    return () => window.clearTimeout(timer);
  }, [firstSlideReady, visibleSlides.length]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsHeroInView(entry.isIntersecting),
      { threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => setIsPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const handleFirstSlideReady = useCallback(() => {
    setFirstSlideReady(true);
  }, []);

  const handleSlideError = useCallback(
    (slideId: string) => {
      setFailedSlideIds((prev) => (prev.includes(slideId) ? prev : [...prev, slideId]));
    },
    [],
  );

  // Unlock active + next slide immediately and preload upcoming slide images so mobile & desktop transitions never flash blank
  useEffect(() => {
    const total = visibleSlides.length;
    if (total === 0) return;

    const nextIdx = (activeIndex + 1) % total;
    setUnlockedSlides((prev) => {
      const nextSet = new Set(prev);
      nextSet.add(activeIndex);
      if (total > 1) nextSet.add(nextIdx);
      return nextSet.size === prev.length ? prev : Array.from(nextSet);
    });

    if (total <= 1) return;

    const preloadIndex = (idx: number) => {
      const target = visibleSlides[idx];
      const raw = target?.imageUrl || target?.product?.image_url;
      const safe =
        raw && !raw.startsWith('/src/')
          ? raw
          : target
          ? HERO_BANNER_IMAGES[target.categoryKey] || ''
          : '';
      if (!safe) return;
      const optimal = getOptimalPreloadSrc(buildResponsiveHeroSources(safe));
      if (optimal && !preloadedUrlsRef.current.has(optimal)) {
        preloadedUrlsRef.current.add(optimal);
        const img = new Image();
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.src = optimal;
      }
    };

    // Preload next slide immediately once first slide is ready (or within 600ms)
    if (firstSlideReady) {
      preloadIndex(nextIdx);
      if (total > 2) {
        preloadIndex((activeIndex + 2) % total);
      }
    }
  }, [activeIndex, firstSlideReady, visibleSlides]);

  const autoplayPaused =
    visibleSlides.length <= 1 ||
    isManuallyPaused ||
    isHovered ||
    isKeyboardFocused ||
    isTouching ||
    !isHeroInView ||
    !isPageVisible;

  // Use setTimeout keyed on activeIndex so manual clicks/dots/swipes cleanly reset the 5-second timer and never leak
  useEffect(() => {
    if (autoplayPaused) return;
    const timer = window.setTimeout(() => {
      if (isHorizontalSwipeRef.current) return;
      setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [autoplayPaused, activeIndex, visibleSlides.length, slidesSignature]);

  const handlePrevSlide = useCallback(() => {
    if (visibleSlides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + visibleSlides.length) % visibleSlides.length);
  }, [visibleSlides.length]);

  const handleNextSlide = useCallback(() => {
    if (visibleSlides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % visibleSlides.length);
  }, [visibleSlides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsTouching(true);
    setIsHovered(false);
    setIsKeyboardFocused(false);
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
    isHorizontalSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    const touch = e.touches[0];
    if (startX === null || startY === null || !touch) return;

    const dx = Math.abs(touch.clientX - startX);
    const dy = Math.abs(touch.clientY - startY);
    if (dx > 14 && dx > dy * 1.35) {
      isHorizontalSwipeRef.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setIsTouching(false);
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    const wasHorizontal = isHorizontalSwipeRef.current;
    const touch = e.changedTouches[0];

    touchStartXRef.current = null;
    touchStartYRef.current = null;
    isHorizontalSwipeRef.current = false;

    if (!touch || startX === null || startY === null || visibleSlides.length <= 1) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (!wasHorizontal && Math.abs(dx) <= Math.abs(dy) * 1.45) return;
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;

    if (dx < 0) handleNextSlide();
    else handlePrevSlide();
  };

  const handleTouchCancel = () => {
    setIsTouching(false);
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    isHorizontalSwipeRef.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (visibleSlides.length <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNextSlide();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrevSlide();
    }
  };

  const resolvedSlides = useMemo(() => {
    return visibleSlides.map((slide, index) => {
      const slideProduct = slide.product ?? null;
      const labelText = (lang === 'bn' ? slide.labelBn : slide.labelEn).trim();
      const titleText = (lang === 'bn' ? slide.titleBn : slide.titleEn).trim();
      const subtitleText = (lang === 'bn' ? slide.subtitleBn : slide.subtitleEn).trim();
      const priceBadgeText = (lang === 'bn' ? slide.priceBadgeBn : slide.priceBadgeEn).trim();
      const ctaText = (lang === 'bn' ? slide.primaryCtaBn : slide.primaryCtaEn).trim();

      const rawLink = (slide.linkUrl || '').trim();
      const resolvedLink = rawLink || (slideProduct ? `/product/${slideProduct.slug}` : '');
      const isExternalLink =
        resolvedLink.startsWith('http://') || resolvedLink.startsWith('https://');

      const hasSale = Boolean(slideProduct && isProductSaleActive(slideProduct));
      const displayPrice = slideProduct
        ? hasSale
          ? Number(slideProduct.sale_price)
          : Number(slideProduct.price)
        : null;
      const hasPrice = displayPrice !== null || Boolean(priceBadgeText);
      const resolvedCtaText =
        ctaText ||
        (resolvedLink ? (slideProduct ? t('hero.shopNow') : t('hero.viewDetails')) : '');

      let variant: 'full' | 'compact' | 'none';
      if (slide.overlayVariant === 'none') {
        variant = 'none';
      } else if (slide.overlayVariant === 'compact') {
        variant = hasPrice || resolvedCtaText ? 'compact' : 'none';
      } else if (slide.overlayVariant === 'full') {
        variant =
          titleText || subtitleText || labelText || hasPrice || ctaText ? 'full' : 'none';
      } else if (titleText || subtitleText || labelText) {
        variant = 'full';
      } else if (hasPrice || ctaText) {
        variant = 'compact';
      } else {
        variant = 'none';
      }

      const altText =
        titleText ||
        labelText ||
        (slideProduct ? tField(slideProduct, 'name') : '') ||
        `${storeDisplayName} ${t('hero.slideLabel', { number: index + 1 })}`;

      return {
        slide,
        slideProduct,
        labelText,
        titleText,
        priceBadgeText,
        displayPrice,
        hasPrice,
        resolvedCtaText,
        resolvedLink,
        isExternalLink,
        variant,
        altText,
      };
    });
  }, [lang, visibleSlides, storeDisplayName, t, tField]);

  const anySlideHasOverlay = useMemo(
    () => resolvedSlides.some((item) => item.variant !== 'none'),
    [resolvedSlides],
  );

  return (
    <>
      <Helmet>
        {firstPreloadSources?.src && (
          <link
            rel="preload"
            as="image"
            href={firstPreloadSources.src}
            imageSrcSet={firstPreloadSources.webpSrcSet}
            imageSizes={firstPreloadSources.sizes}
          />
        )}
      </Helmet>

      <section
        ref={sectionRef}
        aria-label={storeDisplayName}
        className="w-full overflow-x-clip"
      >
        <div className={theme.layout.containerClass}>
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label={t('hero.kicker')}
            tabIndex={0}
            style={{ touchAction: 'pan-y' }}
            onKeyDown={handleKeyDown}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsHovered(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsHovered(false);
            }}
            onPointerDown={() => setIsKeyboardFocused(false)}
            onFocus={(e) => {
              const target = e.target as HTMLElement | null;
              if (target && typeof target.matches === 'function' && target.matches(':focus-visible')) {
                setIsKeyboardFocused(true);
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsKeyboardFocused(false);
              }
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            className={cn(
              'relative w-full overflow-hidden rounded-[16px] md:rounded-[20px] border border-[#17263E]/10 dark:border-white/10 focus:outline-none',
              anySlideHasOverlay
                ? 'grid grid-cols-1 sm:block sm:aspect-[21/8] lg:aspect-[16/5] lg:max-h-[385px]'
                : 'aspect-[15/8] sm:aspect-[21/8] lg:aspect-[16/5] lg:max-h-[385px]',
              visibleSlides.length === 0
                ? 'bg-[#ECEFF4] dark:bg-[#131E33]'
                : 'bg-[#17263E] dark:bg-[#0B1322] shadow-[0_14px_34px_-14px_rgba(15,26,44,0.22)]',
            )}
          >
            {visibleSlides.length === 0 ? (
              <HeroPlaceholderFrame />
            ) : (
              <>
                {/* Stacked Cover Slides with Smooth Compositor Fade */}
                {resolvedSlides.map((item, index) => {
                  const {
                    slide,
                    slideProduct,
                    labelText,
                    titleText,
                    priceBadgeText,
                    displayPrice,
                    hasPrice,
                    resolvedCtaText,
                    resolvedLink,
                    isExternalLink,
                    variant,
                    altText,
                  } = item;
                  const isActive = index === activeIndex;
                  const nextIndex = visibleSlides.length > 1 ? (activeIndex + 1) % visibleSlides.length : -1;
                  const shouldMount =
                    index === 0 ||
                    isActive ||
                    index === nextIndex ||
                    unlockedSlides.includes(index);
                  const hasOverlay = variant !== 'none';
                  const isCompact = variant === 'compact';

                  const slideInner = (
                    <>
                      <div
                        className={cn(
                          'relative w-full overflow-hidden sm:absolute sm:inset-0 sm:h-full',
                          anySlideHasOverlay
                            ? hasOverlay
                              ? 'aspect-[15/8] shrink-0 sm:aspect-auto'
                              : 'h-full min-h-[190px] flex-1 sm:min-h-0'
                            : 'h-full',
                        )}
                      >
                        {shouldMount && (
                          <SlimCoverMedia
                            src={slide.imageUrl || slideProduct?.image_url || ''}
                            alt={altText}
                            eager={index === 0}
                            isActive={isActive}
                            categoryKey={slide.categoryKey}
                            canSkipOnError={visibleSlides.length > 1}
                            onImageReady={index === 0 ? handleFirstSlideReady : undefined}
                            onSlideError={() => handleSlideError(slide.id)}
                          />
                        )}
                      </div>

                      {hasOverlay && (
                        <>
                          {/* Desktop / Tablet subtle bottom-to-top dark gradient (0% to 65%) */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none hidden sm:block absolute inset-x-0 bottom-0 z-10 h-[72%] bg-gradient-to-t from-black/65 via-black/28 to-transparent"
                          />

                          {/* Mobile full-width bottom block + Desktop/Tablet bottom-left readable card */}
                          <div
                            className={cn(
                              'relative z-20 flex-1 w-full bg-gradient-to-b from-[#132138] via-[#0F1A2C] to-[#0B1424] dark:from-[#0E182B] dark:to-[#080F1D] px-4 pt-3 pb-12',
                              'sm:flex-none sm:w-auto sm:max-w-[52%] md:max-w-[45%] sm:absolute sm:bottom-11 lg:bottom-12 sm:left-14 lg:left-16',
                              'sm:rounded-2xl sm:bg-none sm:bg-[#0B1424]/72 sm:dark:bg-[#08101E]/78 sm:backdrop-blur-md sm:border sm:border-white/15 sm:shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)]',
                              isCompact ? 'sm:p-3 md:p-3.5 lg:p-4' : 'sm:p-3 md:p-4 lg:p-5 xl:p-6',
                            )}
                          >
                            {!isCompact && labelText && (
                              <span className="mb-1 hidden lg:inline-block text-[11px] font-bold uppercase tracking-wide text-[#FFB07A]">
                                {labelText}
                              </span>
                            )}

                            {!isCompact && titleText && (
                              <h2 className="py-0.5 text-[18px] sm:text-[18px] md:text-[22px] lg:text-[26px] xl:text-[28px] font-bold leading-[1.34] text-white line-clamp-2 break-words">
                                {titleText}
                              </h2>
                            )}

                            {(hasPrice || resolvedCtaText) && (
                              <div
                                className={cn(
                                  'flex flex-col items-start',
                                  !isCompact && titleText ? 'mt-2 sm:mt-1.5 md:mt-2' : 'mt-0',
                                )}
                              >
                                {displayPrice !== null ? (
                                  <span className="inline-flex items-center rounded-lg border border-[#F47125]/60 bg-[#1B2B45]/95 px-2.5 py-1 text-xs sm:text-[13px] font-bold leading-none text-[#FFB07A] tabular-nums">
                                    {formatPrice(displayPrice)}
                                  </span>
                                ) : priceBadgeText ? (
                                  <span className="inline-flex items-center rounded-lg border border-[#F47125]/60 bg-[#1B2B45]/95 px-2.5 py-1 text-xs sm:text-[13px] font-bold leading-none text-[#FFB07A]">
                                    {priceBadgeText}
                                  </span>
                                ) : null}

                                {resolvedCtaText && (
                                  <span
                                    className={cn(
                                      'inline-flex min-h-[44px] sm:min-h-[34px] md:min-h-[36px] lg:min-h-[40px] w-full sm:w-auto items-center justify-center rounded-xl sm:rounded-full bg-[#F47125] px-4 sm:px-4 lg:px-5 py-2 sm:py-1.5 lg:py-2 text-sm sm:text-xs lg:text-sm font-bold leading-none text-white shadow-sm transition-colors duration-150 group-hover/slide:bg-[#D95F18]',
                                      hasPrice ? 'mt-2.5 sm:mt-2 lg:mt-2.5' : 'mt-0',
                                    )}
                                  >
                                    {resolvedCtaText}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  );

                  const slideClasses = cn(
                    'group/slide w-full h-full transition-opacity',
                    prefersReducedMotion ? 'duration-1000 ease-in-out' : 'duration-700 ease-in-out',
                    anySlideHasOverlay
                      ? 'col-start-1 row-start-1 flex flex-col sm:block sm:absolute sm:inset-0'
                      : 'block absolute inset-0',
                    isActive ? 'z-10 opacity-100' : 'z-0 opacity-0 pointer-events-none',
                  );

                  if (resolvedLink) {
                    if (isExternalLink) {
                      return (
                        <a
                          key={slide.id}
                          href={resolvedLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-hidden={!isActive}
                          tabIndex={isActive ? 0 : -1}
                          className={slideClasses}
                        >
                          {slideInner}
                        </a>
                      );
                    }
                    return (
                      <Link
                        key={slide.id}
                        to={localizedPath(resolvedLink)}
                        aria-hidden={!isActive}
                        tabIndex={isActive ? 0 : -1}
                        className={slideClasses}
                      >
                        {slideInner}
                      </Link>
                    );
                  }

                  return (
                    <div key={slide.id} aria-hidden={!isActive} className={slideClasses}>
                      {slideInner}
                    </div>
                  );
                })}

                {/* Bottom Contrast Scrim Behind Dots & Pause Button */}
                {visibleSlides.length > 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-12 sm:h-14 bg-gradient-to-t from-[#0F1A2C]/45 to-transparent"
                  />
                )}

                {/* Left & Right Circular White Navigation Arrows */}
                {visibleSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevSlide}
                      aria-label={t('hero.prevSlide')}
                      className={cn(
                        'absolute left-2.5 sm:left-4 -translate-y-1/2 z-30 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white text-[#0F1A2C] shadow-[0_4px_14px_rgba(15,26,44,0.22)] transition-[transform,colors] duration-150 hover:scale-105 hover:bg-[#FFF4EC] hover:text-[#F47125] active:scale-95 cursor-pointer',
                        anySlideHasOverlay ? 'top-[92px] sm:top-1/2' : 'top-1/2',
                      )}
                    >
                      <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNextSlide}
                      aria-label={t('hero.nextSlide')}
                      className={cn(
                        'absolute right-2.5 sm:right-4 -translate-y-1/2 z-30 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white text-[#0F1A2C] shadow-[0_4px_14px_rgba(15,26,44,0.22)] transition-[transform,colors] duration-150 hover:scale-105 hover:bg-[#FFF4EC] hover:text-[#F47125] active:scale-95 cursor-pointer',
                        anySlideHasOverlay ? 'top-[92px] sm:top-1/2' : 'top-1/2',
                      )}
                    >
                      <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" aria-hidden="true" />
                    </button>
                  </>
                )}

                {/* Bottom-Center Dots + Active Elongated White Pill + Circular White Pause/Play Button */}
                {visibleSlides.length > 1 && (
                  <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2">
                    <div
                      role="tablist"
                      aria-label={t('hero.kicker')}
                      className="flex items-center gap-0.5 sm:gap-1"
                    >
                      {visibleSlides.map((slide, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={t('hero.selectSlide', { number: idx + 1 })}
                            onClick={() => setActiveIndex(idx)}
                            className="inline-flex h-7 items-center justify-center px-1 cursor-pointer"
                          >
                            <span
                              className={cn(
                                'block h-2 rounded-full transition-[width,background-color] duration-200',
                                isActive
                                  ? 'w-6 sm:w-7 bg-white shadow-xs'
                                  : 'w-2 bg-white/55 hover:bg-white/85',
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsManuallyPaused((prev) => !prev)}
                      aria-pressed={isManuallyPaused}
                      aria-label={isManuallyPaused ? t('hero.play') : t('hero.pause')}
                      className="inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-white text-[#0F1A2C] shadow-[0_3px_10px_rgba(15,26,44,0.25)] transition-[transform,colors] duration-150 hover:scale-105 hover:text-[#F47125] active:scale-95 cursor-pointer"
                    >
                      {isManuallyPaused ? (
                        <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current ml-0.5" aria-hidden="true" />
                      ) : (
                        <Pause className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
