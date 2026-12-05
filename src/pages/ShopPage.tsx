import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Filter, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import type { ProductReviewStats, StorefrontProduct } from '../components/QuickViewModal';
import { Breadcrumb, Button, Drawer, EmptyState, ErrorState, Pagination, Skeleton } from '../components/ui';
import { isDemoBrand, isDemoCategory, isDemoProduct } from '../config/demoCatalog';
import { EDITORIAL_DEMO_IMAGES, PRODUCT_DEMO_IMAGES_BY_SLUG } from '../config/demoImages';
import { useLanguage } from '../hooks/useLanguage';
import { useSettings } from '../hooks/useSettings';
import {
  getCachedActiveBrands,
  getCachedActiveCategories,
} from '../lib/categoryCache';
import { runPublicProductsQuery } from '../lib/demoIsolation';
import { formatNumber } from '../lib/format';
import { resolvePublicImageUrl } from '../lib/imageUrls';
import { isProductSaleActive } from '../lib/pricing';
import {
  buildBreadcrumbJsonLd,
  cleanMetaDescription,
  resolveCanonicalOrigin,
} from '../lib/seo';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import type {
  Brand,
  Campaign,
  CampaignProduct,
  Category,
  ProductImage as DbProductImage,
  PublicProduct,
} from '../types';

const PAGE_SIZE = 20;

export const ShopPage: React.FC = () => {
  const { t } = useTranslation();
  const { lang, localizedPath, tField } = useLanguage();
  const { settings, loading: settingsLoading } = useSettings();
  const { slug: categorySlugParam } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const showDemoData = !settingsLoading && settings.show_demo_data !== false;

  // URL state
  const searchQuery = searchParams.get('q') || '';
  const selectedCategorySlug = categorySlugParam || searchParams.get('category') || '';
  const selectedBrandId = searchParams.get('brand') || '';
  const selectedCampaignId = searchParams.get('campaign') || '';
  const minPriceParam = searchParams.get('min_price') || '';
  const maxPriceParam = searchParams.get('max_price') || '';
  const inStockOnly = searchParams.get('in_stock') === 'true';
  const onSaleOnly = searchParams.get('on_sale') === 'true';
  const minRating = Number(searchParams.get('rating') || '0');
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page') || '1'));

  // Local filter form state for price inputs
  const [priceMinInput, setPriceMinInput] = useState(minPriceParam);
  const [priceMaxInput, setPriceMaxInput] = useState(maxPriceParam);

  // Metadata
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandsMap, setBrandsMap] = useState<Map<string, Brand>>(new Map());
  const [activeCampaignMeta, setActiveCampaignMeta] = useState<Campaign | null>(null);

  // Products and Pagination state
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [reviewsStatsMap, setReviewsStatsMap] = useState<Map<string, ProductReviewStats>>(new Map());
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Mobile Filter Drawer
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const categoriesRef = useRef<Category[]>([]);

  // Sync price inputs when searchParams change
  useEffect(() => {
    setPriceMinInput(minPriceParam);
    setPriceMaxInput(maxPriceParam);
  }, [minPriceParam, maxPriceParam]);

  // Load categories and brands from shared cache on mount
  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const [cats, brs] = await Promise.all([
          getCachedActiveCategories(24),
          getCachedActiveBrands(),
        ]);
        if (!active) return;
        const filteredCats = cats.filter((c) => showDemoData || !isDemoCategory(c));
        categoriesRef.current = filteredCats;
        setCategories(filteredCats);

        const filteredBrands = brs.filter((b) => showDemoData || !isDemoBrand(b));
        setBrands(filteredBrands);
        const map = new Map<string, Brand>();
        filteredBrands.forEach((b) => map.set(b.id, b));
        setBrandsMap(map);
      } catch {
        // Ignore
      }
    }
    void loadMeta();
    return () => {
      active = false;
    };
  }, [showDemoData]);

  // Update URL params helper
  const updateQueryParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === '') {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    // Reset page to 1 when filters change (unless page is what changed)
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams());
    setPriceMinInput('');
    setPriceMaxInput('');
    setIsFilterDrawerOpen(false);
  };

  // Fetch products matching all active filters (single coordinated run, no category double-fetch)
  const fetchProducts = useCallback(async () => {
    if (settingsLoading) {
      setLoading(true);
      return;
    }

    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setHasError(false);

    try {
      const client = supabase;
      const resolvedCategories = (await getCachedActiveCategories(24)).filter(
        (c) => showDemoData || !isDemoCategory(c),
      );
      categoriesRef.current = resolvedCategories;

      // Category filter (match slug by category_id); if slug points to a hidden demo category, show empty
      let matchedCategoryId: string | null = null;
      if (selectedCategorySlug) {
        const cat = resolvedCategories.find((c) => c.slug === selectedCategorySlug);
        if (!cat) {
          setProducts([]);
          setTotalCount(0);
          return;
        }
        matchedCategoryId = cat.id;
      }

      // Campaign filter (optional ?campaign=<id>)
      let campaignProductIds: string[] | null = null;
      if (selectedCampaignId) {
        try {
          const [{ data: campRow, error: campErr }, { data: cpRows, error: cpErr }] = await Promise.all([
            client
              .from('campaigns')
              .select('*')
              .eq('id', selectedCampaignId)
              .eq('is_active', true)
              .maybeSingle(),
            client
              .from('campaign_products')
              .select('product_id, sort_order')
              .eq('campaign_id', selectedCampaignId)
              .order('sort_order', { ascending: true }),
          ]);

          if (campErr || cpErr || !campRow) {
            setActiveCampaignMeta(null);
            setProducts([]);
            setTotalCount(0);
            return;
          }

          const camp = campRow as Campaign;
          const now = Date.now();
          const validSchedule =
            (!camp.starts_at || now >= new Date(camp.starts_at).getTime()) &&
            (!camp.ends_at || now <= new Date(camp.ends_at).getTime());

          if (!validSchedule || (!showDemoData && camp.is_demo)) {
            setActiveCampaignMeta(null);
            setProducts([]);
            setTotalCount(0);
            return;
          }

          setActiveCampaignMeta(camp);
          campaignProductIds = ((cpRows ?? []) as Pick<CampaignProduct, 'product_id'>[]).map(
            (r) => r.product_id,
          );
          if (campaignProductIds.length === 0) {
            setProducts([]);
            setTotalCount(0);
            return;
          }
        } catch {
          setActiveCampaignMeta(null);
          setProducts([]);
          setTotalCount(0);
          return;
        }
      } else {
        setActiveCampaignMeta(null);
      }

      const { data, count, error } = await runPublicProductsQuery<PublicProduct>(
        async (cols, filterReal) => {
          let query = client.from('public_products').select(cols, { count: 'exact' });

          if (filterReal) {
            query = query.eq('is_demo', false);
          }

          if (campaignProductIds) {
            query = query.in('id', campaignProductIds);
          }

          // Search query (Bangla or English)
          if (searchQuery.trim()) {
            const term = searchQuery.trim();
            query = query.or(`name_bn.ilike.%${term}%,name_en.ilike.%${term}%`);
          }

          if (matchedCategoryId) {
            query = query.eq('category_id', matchedCategoryId);
          }

          // Brand filter
          if (selectedBrandId) {
            query = query.eq('brand_id', selectedBrandId);
          }

          // In Stock filter
          if (inStockOnly) {
            query = query.gt('stock', 0);
          }

          // On Sale filter
          if (onSaleOnly) {
            query = query.not('sale_price', 'is', null);
          }

          // Price range
          if (minPriceParam && !isNaN(Number(minPriceParam))) {
            query = query.gte('price', Number(minPriceParam));
          }
          if (maxPriceParam && !isNaN(Number(maxPriceParam))) {
            query = query.lte('price', Number(maxPriceParam));
          }

          // Sorting
          if (sort === 'price_asc') {
            query = query.order('price', { ascending: true });
          } else if (sort === 'price_desc') {
            query = query.order('price', { ascending: false });
          } else if (sort === 'popular') {
            query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
          } else {
            query = query.order('created_at', { ascending: false });
          }

          // Pagination
          const from = (page - 1) * PAGE_SIZE;
          const to = from + PAGE_SIZE - 1;
          query = query.range(from, to);

          const res = await query;
          return {
            data: res.data as PublicProduct[] | null,
            count: res.count,
            error: res.error,
          };
        },
        !showDemoData,
      );

      if (error) {
        setHasError(true);
        setProducts([]);
        return;
      }

      const rawProds = (data ?? []) as unknown as PublicProduct[];
      const demoFiltered = rawProds.filter((p) => showDemoData || !isDemoProduct(p));
      const prods = onSaleOnly ? demoFiltered.filter((p) => isProductSaleActive(p)) : demoFiltered;
      setTotalCount(
        prods.length === rawProds.length ? (count ?? prods.length) : prods.length,
      );

      if (prods.length > 0) {
        const ids = prods.map((p) => p.id);
        const catSlugById = new Map<string, string>();
        resolvedCategories.forEach((c) => catSlugById.set(c.id, c.slug));

        const [{ data: imgData }, { data: revData }] = await Promise.all([
          supabase
            .from('product_images')
            .select('product_id, image_url, sort_order')
            .in('product_id', ids)
            .order('sort_order', { ascending: true }),
          supabase
            .from('reviews')
            .select('product_id, rating')
            .in('product_id', ids)
            .eq('is_approved', true),
        ]);

        const imgListMap = new Map<string, string[]>();
        (imgData as DbProductImage[] | null)?.forEach((img) => {
          const resolved = resolvePublicImageUrl(img.image_url, 'product-images');
          if (resolved) {
            const existing = imgListMap.get(img.product_id) ?? [];
            existing.push(resolved);
            imgListMap.set(img.product_id, existing);
          }
        });

        const rawStats = new Map<string, { sum: number; count: number }>();
        (revData as Array<{ product_id: string; rating: number }> | null)?.forEach((r) => {
          const prev = rawStats.get(r.product_id) ?? { sum: 0, count: 0 };
          rawStats.set(r.product_id, {
            sum: prev.sum + Number(r.rating || 5),
            count: prev.count + 1,
          });
        });
        const nextStats = new Map<string, ProductReviewStats>();
        rawStats.forEach((v, k) => {
          nextStats.set(k, { avg: Number((v.sum / v.count).toFixed(1)), count: v.count });
        });
        setReviewsStatsMap(nextStats);

        setProducts(
          prods.map((p) => {
            const dbUrls = imgListMap.get(p.id) ?? [];
            const fallbackUrls = showDemoData ? PRODUCT_DEMO_IMAGES_BY_SLUG[p.slug] ?? [] : [];
            const combined = dbUrls.length > 0 ? dbUrls : fallbackUrls;
            return {
              ...p,
              category_slug: p.category_id ? catSlugById.get(p.category_id) ?? null : null,
              image_url: combined[0] ?? null,
              image_urls: combined,
            };
          }),
        );
      } else {
        setProducts([]);
      }
    } catch {
      setHasError(true);
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    selectedCategorySlug,
    selectedBrandId,
    selectedCampaignId,
    minPriceParam,
    maxPriceParam,
    inStockOnly,
    onSaleOnly,
    sort,
    page,
    showDemoData,
    settingsLoading,
  ]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Active Category Name for page title and breadcrumbs
  const currentCategory = useMemo(() => {
    return categories.find((c) => c.slug === selectedCategorySlug);
  }, [categories, selectedCategorySlug]);

  const pageTitle = activeCampaignMeta
    ? tField(activeCampaignMeta, 'title')
    : currentCategory
    ? tField(currentCategory, 'name')
    : searchQuery
    ? `"${searchQuery}" - ${t('shop.title')}`
    : t('shop.title');

  const activeFilterCount = [
    selectedCategorySlug,
    selectedBrandId,
    selectedCampaignId,
    minPriceParam,
    maxPriceParam,
    inStockOnly ? '1' : '',
    onSaleOnly ? '1' : '',
    searchQuery,
  ].filter(Boolean).length;

  // Filter Sidebar Content (used in desktop and mobile drawer)
  const FilterContent = (
    <div className="space-y-6">
      {/* Category filter */}
      <div>
        <h3 className="text-sm font-bold text-[#0F1A2C]">{t('shop.categories')}</h3>
        <div className="mt-3 space-y-1">
          <button
            type="button"
            onClick={() => updateQueryParam({ category: null })}
            className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
              !selectedCategorySlug
                ? 'bg-[#F47125]/10 font-bold text-[#D95F18]'
                : 'text-[#0F1A2C] hover:bg-[#F5F7FA]'
            }`}
          >
            <span>{t('shop.allCategories')}</span>
          </button>
          {categories.map((cat) => {
            const active = selectedCategorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateQueryParam({ category: cat.slug })}
                className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F47125]/10 font-bold text-[#D95F18]'
                    : 'text-[#0F1A2C] hover:bg-[#F5F7FA]'
                }`}
              >
                <span>{tField(cat, 'name')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brand filter */}
      {brands.length > 0 && (
        <div className="border-t border-[#17263E]/10 pt-5">
          <h3 className="text-sm font-bold text-[#0F1A2C]">{t('shop.brands')}</h3>
          <div className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => updateQueryParam({ brand: null })}
              className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                !selectedBrandId
                  ? 'bg-[#F47125]/10 font-bold text-[#D95F18]'
                  : 'text-[#0F1A2C] hover:bg-[#F5F7FA]'
              }`}
            >
              <span>{t('shop.allBrands')}</span>
            </button>
            {brands.map((b) => {
              const active = selectedBrandId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateQueryParam({ brand: b.id })}
                  className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F47125]/10 font-bold text-[#D95F18]'
                      : 'text-[#0F1A2C] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span>{b.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Price Range Filter */}
      <div className="border-t border-[#17263E]/10 pt-5">
        <h3 className="text-sm font-bold text-[#0F1A2C]">{t('shop.priceRange')}</h3>
        <div className="mt-3 flex items-center gap-2">
          <input
            type="number"
            min="0"
            value={priceMinInput}
            onChange={(e) => setPriceMinInput(e.target.value)}
            placeholder={t('shop.minPrice')}
            className="w-full rounded-[8px] border border-[#17263E]/15 px-3 py-2 text-xs text-[#0F1A2C] focus:border-[#F47125] focus:outline-none"
          />
          <span className="text-[#5B6577]">-</span>
          <input
            type="number"
            min="0"
            value={priceMaxInput}
            onChange={(e) => setPriceMaxInput(e.target.value)}
            placeholder={t('shop.maxPrice')}
            className="w-full rounded-[8px] border border-[#17263E]/15 px-3 py-2 text-xs text-[#0F1A2C] focus:border-[#F47125] focus:outline-none"
          />
        </div>
        <Button
          size="sm"
          variant="outline"
          className="mt-2.5 w-full text-xs"
          onClick={() => {
            updateQueryParam({
              min_price: priceMinInput.trim() || null,
              max_price: priceMaxInput.trim() || null,
            });
            setIsFilterDrawerOpen(false);
          }}
        >
          {t('shop.applyPrice')}
        </Button>
      </div>

      {/* Toggle Checkboxes: In Stock & On Sale */}
      <div className="border-t border-[#17263E]/10 pt-5 space-y-3">
        <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F1A2C] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) =>
              updateQueryParam({ in_stock: e.target.checked ? 'true' : null })
            }
            className="h-4 w-4 rounded border-[#17263E]/20 text-[#F47125] focus:ring-[#F47125]"
          />
          <span>{t('shop.inStockOnly')}</span>
        </label>

        <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F1A2C] cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) =>
              updateQueryParam({ on_sale: e.target.checked ? 'true' : null })
            }
            className="h-4 w-4 rounded border-[#17263E]/20 text-[#F47125] focus:ring-[#F47125]"
          />
          <span>{t('shop.onSaleOnly')}</span>
        </label>
      </div>

      {/* Clear Filters Button */}
      <div className="border-t border-[#17263E]/10 pt-5">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClearFilters}
          className="w-full text-xs text-[#DC2626] hover:bg-[#DC2626]/10"
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
        >
          {t('shop.clearFilters')}
        </Button>
      </div>
    </div>
  );

  const siteOrigin = resolveCanonicalOrigin();
  const storeDisplayName =
    (lang === 'bn' ? settings.store_name_bn : settings.store_name_en) || t('brand.name');

  const isInvalidCategorySlug =
    Boolean(selectedCategorySlug) && categories.length > 0 && !currentCategory;

  const hasFacetedQuery = Boolean(
    searchQuery ||
      selectedBrandId ||
      minPriceParam ||
      maxPriceParam ||
      inStockOnly ||
      onSaleOnly ||
      minRating > 0 ||
      sort !== 'newest' ||
      (!categorySlugParam && searchParams.get('category')),
  );

  const canonicalSubPath = currentCategory
    ? `/category/${currentCategory.slug}`
    : categorySlugParam
    ? `/category/${categorySlugParam}`
    : '/shop';

  const canonicalUrl =
    !hasFacetedQuery && page > 1
      ? `${siteOrigin}/${lang}${canonicalSubPath}?page=${page}`
      : `${siteOrigin}/${lang}${canonicalSubPath}`;

  const seoTitle =
    (currentCategory && tField(currentCategory, 'seo_title')) ||
    `${pageTitle} — ${storeDisplayName}`;

  const seoDescription = cleanMetaDescription(
    (currentCategory && tField(currentCategory, 'seo_desc')) ||
      (currentCategory
        ? lang === 'bn'
          ? `${tField(currentCategory, 'name')} ক্যাটাগরির সেরা ও অরিজিনাল গ্যাজেট কিনুন ${storeDisplayName}-এ। সারা বাংলাদেশে দ্রুত ক্যাশ অন ডেলিভারি।`
          : `Shop original ${tField(currentCategory, 'name')} online at ${storeDisplayName} with fast Cash on Delivery across Bangladesh.`
        : lang === 'bn'
        ? `${storeDisplayName} শপ ক্যাটালগে স্মার্ট ওয়াচ, হেডফোন, ইয়ারবাডস, লাইটিং ও হোম অ্যাপ্লায়েন্স ব্রাউজ করুন। সারা দেশে ক্যাশ অন ডেলিভারি।`
        : `Browse smart watches, headphones, earbuds, lighting, and home appliances at ${storeDisplayName} with nationwide Cash on Delivery.`),
  );

  const ogImageUrl =
    currentCategory?.image_url && /^https?:\/\//i.test(currentCategory.image_url)
      ? currentCategory.image_url
      : `${siteOrigin}/pwa-512x512.png`;

  const shouldNoindex = hasFacetedQuery || isInvalidCategorySlug;

  const breadcrumbJsonLd = useMemo(
    () =>
      buildBreadcrumbJsonLd(
        [
          { name: t('nav.home'), url: `/${lang}` },
          { name: t('shop.title'), url: `/${lang}/shop` },
          ...(currentCategory
            ? [
                {
                  name: tField(currentCategory, 'name'),
                  url: `/${lang}/category/${currentCategory.slug}`,
                },
              ]
            : []),
        ],
        siteOrigin,
      ),
    [currentCategory, lang, siteOrigin, t, tField],
  );

  const collectionJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: pageTitle,
      description: seoDescription,
      url: canonicalUrl,
      inLanguage: lang,
      ...(products.length > 0
        ? {
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: products.length,
              itemListElement: products.slice(0, 12).map((p, idx) => ({
                '@type': 'ListItem',
                position: (page - 1) * PAGE_SIZE + idx + 1,
                url: `${siteOrigin}/${lang}/product/${p.slug}`,
                name: lang === 'bn' ? p.name_bn : p.name_en,
              })),
            },
          }
        : {}),
    }),
    [canonicalUrl, lang, page, pageTitle, products, seoDescription, siteOrigin],
  );

  return (
    <>
      <Helmet>
        <html lang={lang} />
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta
          name="robots"
          content={
            shouldNoindex
              ? 'noindex, follow'
              : 'index, follow, max-image-preview:large, max-snippet:-1'
          }
        />
        <link rel="canonical" href={canonicalUrl} />
        <link rel="alternate" hrefLang="bn" href={`${siteOrigin}/bn${canonicalSubPath}`} />
        <link rel="alternate" hrefLang="en" href={`${siteOrigin}/en${canonicalSubPath}`} />
        <link rel="alternate" hrefLang="x-default" href={`${siteOrigin}/bn${canonicalSubPath}`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={storeDisplayName} />
        <meta property="og:locale" content={lang === 'bn' ? 'bn_BD' : 'en_US'} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:image" content={ogImageUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <meta name="twitter:image" content={ogImageUrl} />
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(collectionJsonLd)}</script>
      </Helmet>

      <div className="mx-auto max-w-[1440px] px-4 pt-6 pb-20 sm:px-6 sm:py-8 lg:px-8">
        {/* Breadcrumb */}
        <Breadcrumb
          items={[
            { label: t('nav.home'), to: localizedPath('/') },
            { label: t('shop.title'), to: localizedPath('/shop') },
            ...(currentCategory ? [{ label: tField(currentCategory, 'name') }] : []),
          ]}
        />

        {/* Header Strip with Title, Filter count, Sort selector */}
        <div className="mt-5 flex flex-col gap-3.5 border-b border-[#17263E]/8 pb-5 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F1A2C] sm:text-3xl">{pageTitle}</h1>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {t('shop.showingResults', { total: formatNumber(totalCount, lang) })}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2.5 sm:justify-end sm:gap-3">
            {/* Mobile Filter Trigger Button (44px touch target) */}
            <button
              type="button"
              onClick={() => setIsFilterDrawerOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#17263E]/15 bg-white px-3.5 text-xs sm:text-sm font-semibold text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-[#F8FAFC] transition-colors cursor-pointer lg:hidden"
            >
              <Filter className="h-4 w-4 text-[#17263E]" aria-hidden="true" />
              <span>{t('shop.filterTitle')}</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F47125] px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {formatNumber(activeFilterCount, lang)}
                </span>
              )}
            </button>

            {/* Sort Selector */}
            <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
              <span className="hidden sm:inline text-xs font-medium text-[#64748B] whitespace-nowrap">
                {t('shop.sortLabel')}:
              </span>
              <select
                value={sort}
                onChange={(e) => updateQueryParam({ sort: e.target.value })}
                aria-label={t('shop.sortLabel')}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-[#17263E]/15 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0F1A2C] focus:border-[#F47125] focus:outline-none cursor-pointer"
              >
                <option value="newest">{t('shop.sortNewest')}</option>
                <option value="price_asc">{t('shop.sortPriceAsc')}</option>
                <option value="price_desc">{t('shop.sortPriceDesc')}</option>
                <option value="popular">{t('shop.sortPopular')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable Quick Category & Quick-Filter Strip (great for mobile one-thumb browsing) */}
        <div className="-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 scroll-px-4 no-scrollbar touch-pan-x sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:mx-0 lg:px-0">
          <button
            type="button"
            onClick={() => updateQueryParam({ category: null })}
            className={cn(
              'inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-xs sm:text-sm font-semibold leading-[1.4] whitespace-nowrap transition-colors cursor-pointer',
              !selectedCategorySlug
                ? 'border-[#17263E] bg-[#17263E] text-white'
                : 'border-[#17263E]/12 bg-white text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-[#F8FAFC]',
            )}
          >
            {t('shop.allCategories')}
          </button>

          {categories.map((cat) => {
            const active = selectedCategorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateQueryParam({ category: active ? null : cat.slug })}
                className={cn(
                  'inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-xs sm:text-sm font-semibold leading-[1.4] whitespace-nowrap transition-colors cursor-pointer',
                  active
                    ? 'border-[#17263E] bg-[#17263E] text-white'
                    : 'border-[#17263E]/12 bg-white text-[#0F1A2C] hover:border-[#17263E]/30 hover:bg-[#F8FAFC]',
                )}
              >
                {tField(cat, 'name')}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => updateQueryParam({ on_sale: onSaleOnly ? null : 'true' })}
            className={cn(
              'inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-xs sm:text-sm font-semibold leading-[1.4] whitespace-nowrap transition-colors cursor-pointer lg:hidden',
              onSaleOnly
                ? 'border-[#F47125] bg-[#F47125] text-white'
                : 'border-[#17263E]/12 bg-[#FFF8F3] text-[#D95F18] hover:border-[#F47125]/40',
            )}
          >
            {t('shop.onSaleOnly')}
          </button>

          <button
            type="button"
            onClick={() => updateQueryParam({ in_stock: inStockOnly ? null : 'true' })}
            className={cn(
              'inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-xs sm:text-sm font-semibold leading-[1.4] whitespace-nowrap transition-colors cursor-pointer lg:hidden',
              inStockOnly
                ? 'border-[#17263E] bg-[#17263E] text-white'
                : 'border-[#17263E]/12 bg-white text-[#0F1A2C] hover:border-[#17263E]/30',
            )}
          >
            {t('shop.inStockOnly')}
          </button>
        </div>

        {/* Active Filter Quick Clear Bar */}
        {(selectedCategorySlug ||
          selectedBrandId ||
          minPriceParam ||
          maxPriceParam ||
          inStockOnly ||
          onSaleOnly ||
          searchQuery) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {searchQuery && (
              <button
                type="button"
                onClick={() => updateQueryParam({ q: null })}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F6F9] px-2.5 py-1.5 font-medium text-[#0F1A2C] hover:bg-[#E9EEF5] cursor-pointer"
              >
                <span>"{searchQuery}"</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {selectedBrandId && brandsMap.get(selectedBrandId) && (
              <button
                type="button"
                onClick={() => updateQueryParam({ brand: null })}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F6F9] px-2.5 py-1.5 font-medium text-[#0F1A2C] hover:bg-[#E9EEF5] cursor-pointer"
              >
                <span>{brandsMap.get(selectedBrandId)?.name}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {inStockOnly && (
              <button
                type="button"
                onClick={() => updateQueryParam({ in_stock: null })}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F6F9] px-2.5 py-1.5 font-medium text-[#0F1A2C] hover:bg-[#E9EEF5] cursor-pointer"
              >
                <span>{t('shop.inStockOnly')}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {onSaleOnly && (
              <button
                type="button"
                onClick={() => updateQueryParam({ on_sale: null })}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F6F9] px-2.5 py-1.5 font-medium text-[#0F1A2C] hover:bg-[#E9EEF5] cursor-pointer"
              >
                <span>{t('shop.onSaleOnly')}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[#F47125] hover:underline px-1.5 cursor-pointer"
            >
              {t('shop.clearFilters')}
            </button>
          </div>
        )}

        {/* Main Grid: Filters Sidebar (Desktop) + Products Area */}
        <div className="mt-5 grid grid-cols-1 items-start gap-7 sm:mt-6 lg:grid-cols-12">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 rounded-2xl border border-[#17263E]/8 bg-white p-5 sticky top-24">
            <div className="flex items-center gap-2 pb-4 border-b border-[#17263E]/8 text-sm font-bold text-[#0F1A2C]">
              <SlidersHorizontal className="h-4 w-4 text-[#F47125]" />
              <span>{t('shop.filterTitle')}</span>
            </div>
            <div className="pt-4">{FilterContent}</div>
          </aside>

          {/* Products Content Area */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton key={idx} variant="card" />
                ))}
              </div>
            ) : hasError ? (
              <ErrorState onRetry={() => void fetchProducts()} />
            ) : products.length === 0 ? (
              <EmptyState
                imageUrl={showDemoData ? EDITORIAL_DEMO_IMAGES.emptyShowcase : undefined}
                title={t('shop.noProductsFound')}
                description={t('shop.tryAdjusting')}
                actionLabel={t('shop.clearFilters')}
                onAction={handleClearFilters}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      brandsMap={brandsMap}
                      reviewStats={reviewsStatsMap.get(product.id) ?? null}
                      compactOnMobile
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex justify-center">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onPageChange={(p) => updateQueryParam({ page: String(p) })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <Drawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        position="right"
        title={t('shop.filterDrawerTitle')}
      >
        <div className="pb-6">{FilterContent}</div>
      </Drawer>
    </>
  );
};
