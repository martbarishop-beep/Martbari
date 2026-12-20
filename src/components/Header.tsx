import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { isDemoCategory } from '../config/demoCatalog';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLanguage } from '../hooks/useLanguage';
import { useSettings } from '../hooks/useSettings';
import { CATALOG_REV_STORAGE_KEY, getCachedActiveCategories } from '../lib/categoryCache';
import { formatNumber } from '../lib/format';
import { resolvePublicImageUrl } from '../lib/imageUrls';
import { cn } from '../lib/utils';
import type { Category } from '../types';
import { BrandLogoText } from './BrandLogoText';
import { PWAInstallButton } from './PWAInstallButton';
import { SearchAutocomplete } from './SearchAutocomplete';

const LazyMobileNavDrawer = lazy(() =>
  import('./MobileNavDrawer').then((m) => ({ default: m.MobileNavDrawer })),
);

export const Header: React.FC = () => {
  const { t } = useTranslation();
  const { lang, switchLanguage, localizedPath, tField } = useLanguage();
  const { totalItems, openMiniCart } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { settings, loading: settingsLoading } = useSettings();

  const { pathname, search } = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileSearchCloseSignal, setMobileSearchCloseSignal] = useState(0);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  const categoriesMenuRef = useRef<HTMLDivElement>(null);
  const mobileSearchToggleRef = useRef<HTMLButtonElement>(null);
  const mobileSearchPanelRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const showDemoData = !settingsLoading && settings.show_demo_data !== false;
  const resolvedLogoUrl = resolvePublicImageUrl(settings.logo_url, 'site-assets') || '/logo-icon.png';
  const [logoSrc, setLogoSrc] = useState(resolvedLogoUrl);

  useEffect(() => {
    setLogoSrc(resolvedLogoUrl);
  }, [resolvedLogoUrl]);

  useEffect(() => {
    const sentinel = topSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsScrolled(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const loadCategories = () => {
      void getCachedActiveCategories(12).then((data) => {
        if (active) {
          setCategories(data);
        }
      });
    };
    loadCategories();
    const onStorage = (e: StorageEvent) => {
      if (e.key === CATALOG_REV_STORAGE_KEY) {
        loadCategories();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (!categoriesOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (categoriesMenuRef.current && !categoriesMenuRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoriesOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [categoriesOpen]);

  const closeMobileSearch = useCallback(() => {
    setMobileSearchOpen(false);
    setMobileSearchCloseSignal((prev) => prev + 1);
    mobileSearchInputRef.current?.blur();
  }, []);

  const handleToggleMobileSearch = () => {
    if (mobileSearchOpen) {
      closeMobileSearch();
      return;
    }
    setMobileMenuOpen(false);
    flushSync(() => {
      setMobileSearchOpen(true);
    });
    mobileSearchInputRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!mobileSearchOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        mobileSearchPanelRef.current?.contains(target) ||
        mobileSearchToggleRef.current?.contains(target)
      ) {
        return;
      }
      closeMobileSearch();
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMobileSearch();
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [mobileSearchOpen, closeMobileSearch]);

  useEffect(() => {
    closeMobileSearch();
  }, [pathname, search, closeMobileSearch]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        closeMobileSearch();
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, [closeMobileSearch]);

  const visibleCategories = categories.filter(
    (c) => showDemoData || !isDemoCategory(c),
  );

  const navItems = [
    { label: t('nav.home'), to: localizedPath('/') },
    { label: t('nav.shop'), to: localizedPath('/shop') },
    { label: t('nav.trackOrder'), to: localizedPath('/track-order') },
    { label: t('nav.contact'), to: localizedPath('/contact') },
  ];

  const storeName =
    (lang === 'bn' ? settings.store_name_bn : settings.store_name_en) || t('brand.name');

  return (
    <>
      <div ref={topSentinelRef} className="pointer-events-none h-px w-full bg-[#17263E] print:hidden" aria-hidden="true" />
      <header
        className={cn(
          'print:hidden sticky top-0 z-40 min-h-[64px] overflow-visible transition-colors duration-150 text-white border-b border-white/10',
          isScrolled
            ? 'bg-[#111D31] shadow-[0_8px_24px_-12px_rgba(7,14,26,0.55)]'
            : 'bg-[#17263E]',
        )}
      >
        <div className="mx-auto flex h-16 md:h-[68px] max-w-[1280px] items-center justify-between gap-2 sm:gap-3 overflow-visible px-3 sm:px-5 md:gap-5 lg:gap-6 xl:px-7">
          {/* Block 1: Mobile Menu Trigger + Brand Logo (Icon + Name, never wraps or shrinks) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-visible whitespace-nowrap shrink-0">
            <button
              type="button"
              onClick={() => {
                closeMobileSearch();
                setMobileMenuOpen(true);
              }}
              aria-label={t('nav.menu')}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-white/85 hover:bg-white/10 hover:text-white transition-colors duration-100 active:scale-95 lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              to={localizedPath('/')}
              className="flex items-center gap-2 sm:gap-[10px] overflow-visible whitespace-nowrap shrink-0 group"
            >
              <span className="flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center">
                <img
                  src={logoSrc}
                  alt=""
                  aria-hidden="true"
                  width={40}
                  height={40}
                  decoding="async"
                  fetchPriority="high"
                  onError={() => {
                    if (logoSrc !== '/logo-icon.png') setLogoSrc('/logo-icon.png');
                  }}
                  className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)] transition-transform duration-150 group-hover:scale-105"
                />
              </span>
              <span
                data-lang={lang}
                className="header-brand-text shrink-0 whitespace-nowrap"
              >
                <BrandLogoText />
              </span>
            </Link>
          </div>

          {/* Block 2: Desktop Navigation Menu (normal flow to the right of logo with >=24px gap) */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-[13.5px] font-medium text-white/80 whitespace-nowrap shrink-0"
          >
            {navItems.slice(0, 2).map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={index === 0}
                className={({ isActive }) =>
                  cn(
                    'relative py-2 whitespace-nowrap shrink-0 transition-colors duration-100',
                    isActive
                      ? 'text-white font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-[#F47125]'
                      : 'hover:text-white',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}

            {/* Interactive Categories Popover */}
            {visibleCategories.length > 0 && (
              <div ref={categoriesMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  aria-expanded={categoriesOpen}
                  onClick={() => setCategoriesOpen((prev) => !prev)}
                  className={cn(
                    'inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 transition-colors duration-100 cursor-pointer',
                    categoriesOpen ? 'text-white font-semibold' : 'hover:text-white',
                  )}
                >
                  <span>{t('nav.categories')}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-100',
                      categoriesOpen ? 'rotate-180 text-[#F47125]' : 'opacity-70',
                    )}
                  />
                </button>

                {categoriesOpen && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#17263E]/12 bg-white p-2 text-[#0F1A2C] shadow-[0_20px_44px_-14px_rgba(15,26,44,0.28)]">
                    <div className="grid grid-cols-1 gap-0.5">
                      {visibleCategories.slice(0, 7).map((cat) => (
                        <Link
                          key={cat.id}
                          to={localizedPath(`/category/${cat.slug}`)}
                          onClick={() => setCategoriesOpen(false)}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#0F1A2C] hover:bg-[#F6F8FB] hover:text-[#F47125] transition-colors duration-100"
                        >
                          <span className="truncate">{tField(cat, 'name')}</span>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-35" />
                        </Link>
                      ))}
                    </div>
                    <div className="mt-1.5 border-t border-[#17263E]/8 pt-1.5">
                      <Link
                        to={localizedPath('/shop')}
                        onClick={() => setCategoriesOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#F47125] hover:bg-[#FFF8F3] transition-colors duration-100"
                      >
                        <span>{t('nav.allCategories')}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {navItems.slice(2).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'relative py-2 whitespace-nowrap shrink-0 transition-colors duration-100',
                    isActive
                      ? 'text-white font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-[#F47125]'
                      : 'hover:text-white',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Block 3: Flexible Search Box (tablet & desktop, 160px-320px) */}
          <div className="hidden md:block flex-1 min-w-[160px] max-w-[320px]">
            <SearchAutocomplete surface="dark" />
          </div>

          {/* Block 4: Utilities (Wishlist, Language, Install, Mobile Search, Cart at far right) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Wishlist */}
            <Link
              to={localizedPath('/shop')}
              title={t('nav.wishlist')}
              aria-label={t('nav.wishlist')}
              className="relative hidden sm:inline-flex lg:hidden xl:inline-flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white transition-colors duration-100 active:scale-95 shrink-0"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F47125] px-1 text-[10px] font-bold text-white tabular-nums">
                  {formatNumber(wishlistCount, lang)}
                </span>
              )}
            </Link>

            {/* Language Switcher (BN | EN) */}
            <div
              role="group"
              aria-label={t('lang.switchLabel')}
              className="hidden sm:inline-flex items-center text-xs font-semibold text-white/55 pl-0.5 shrink-0 whitespace-nowrap"
            >
              <button
                type="button"
                onClick={() => switchLanguage('bn')}
                className={cn(
                  'px-1.5 py-1 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer',
                  lang === 'bn' ? 'text-white' : 'text-white/50 hover:text-white/90',
                )}
              >
                বাংলা
              </button>
              <span className="text-white/25" aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => switchLanguage('en')}
                className={cn(
                  'px-1.5 py-1 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer',
                  lang === 'en' ? 'text-white' : 'text-white/50 hover:text-white/90',
                )}
              >
                EN
              </button>
            </div>

            {/* PWA Install Button (icon-only below 1280px, full label at xl+) */}
            <div className="hidden md:block shrink-0">
              <PWAInstallButton />
            </div>

            {/* Mobile Search Toggle Button (thumb-reach >= 44x44px, mobile only) */}
            <button
              ref={mobileSearchToggleRef}
              type="button"
              onClick={handleToggleMobileSearch}
              aria-label={mobileSearchOpen ? t('nav.closeSearch') : t('nav.searchButton')}
              aria-expanded={mobileSearchOpen}
              aria-controls="mobile-header-search-panel"
              className={cn(
                'inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer md:hidden',
                mobileSearchOpen
                  ? 'bg-white/16 text-[#FF9D5C]'
                  : 'text-white/90 hover:bg-white/10 hover:text-white',
              )}
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Cart Button (Far Right) */}
            <button
              type="button"
              onClick={() => {
                closeMobileSearch();
                openMiniCart();
              }}
              aria-label={t('nav.cart')}
              className="relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/10 px-2.5 xl:px-3 text-xs font-semibold text-white hover:border-white/35 hover:bg-white/16 transition-all duration-100 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 text-[#FF9D5C] shrink-0" />
              <span className="hidden xl:inline">{t('nav.cart')}</span>
              <span
                className={cn(
                  'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums transition-colors duration-100',
                  totalItems > 0
                    ? 'bg-[#F47125] text-white'
                    : 'bg-white/15 text-white/90',
                )}
              >
                {formatNumber(totalItems, lang)}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Expandable Search Overlay (zero layout shift, sticky beneath header) */}
        <div
          id="mobile-header-search-panel"
          ref={mobileSearchPanelRef}
          aria-hidden={!mobileSearchOpen}
          className={cn(
            'absolute inset-x-0 top-full z-50 border-t border-white/10 border-b border-white/15 bg-[#142238] shadow-[0_14px_30px_-12px_rgba(7,14,26,0.55)] transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none md:hidden',
            mobileSearchOpen
              ? 'visible translate-y-0 opacity-100 pointer-events-auto'
              : 'invisible -translate-y-2 opacity-0 pointer-events-none',
          )}
        >
          <div className="mx-auto flex max-w-[1280px] items-center gap-2 px-3 py-2.5 sm:px-5">
            <div className="min-w-0 flex-1">
              <SearchAutocomplete
                isMobile
                surface="dark"
                inputRef={mobileSearchInputRef}
                onSearchSubmit={closeMobileSearch}
                closeSignal={mobileSearchCloseSignal}
              />
            </div>
            <button
              type="button"
              onClick={closeMobileSearch}
              aria-label={t('nav.closeSearch')}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white active:scale-95 transition-colors duration-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer (Lazy-loaded on first open) */}
      {mobileMenuOpen && (
        <Suspense fallback={null}>
          <LazyMobileNavDrawer
            isOpen={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
            storeName={storeName}
            navItems={navItems}
            visibleCategories={visibleCategories}
          />
        </Suspense>
      )}
    </>
  );
};
