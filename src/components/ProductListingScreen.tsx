import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Heart,
  Layers,
  MapPin,
  Package,
  RefreshCw,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import type { Product, ProductCategory, ProductReview, SortOption } from '../types/store';
import { formatINR, getDiscountPercent } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';

interface ProductListingScreenProps {
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (productId: string, variantId: string, quantity?: number) => void;
  onGoToBag: () => void;
}

type CategoryTab = 'All' | ProductCategory | 'Saved';
type PriceBand = 'all' | 'under-1500' | '1500-4000' | 'above-4000';

const CATEGORIES: CategoryTab[] = ['All', 'Audio', 'Lighting', 'Desk', 'Objects', 'Saved'];

const HERO_SLIDE_IDS = [
  'turntable-01',
  'pocket-synth',
  'cantilever-lamp',
  'mechanical-keypad',
  'pour-kettle',
] as const;

const PRICE_OPTIONS: { id: PriceBand; label: string }[] = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-1500', label: 'Under ₹1,500' },
  { id: '1500-4000', label: '₹1,500 – ₹4,000' },
  { id: 'above-4000', label: 'Above ₹4,000' },
];

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
  { id: 'discount-desc', label: 'Discount: High to Low' },
];

export const ProductListingScreen: React.FC<ProductListingScreenProps> = ({
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onGoToBag,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Hero Auto-Slider state
  const heroSlides = useMemo(
    () =>
      HERO_SLIDE_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(
        (p): p is Product => Boolean(p)
      ),
    []
  );
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroHovered, setHeroHovered] = useState(false);
  const heroTouchStartXRef = useRef<number | null>(null);

  // Track chosen variant per product card (shared with hero slides too)
  const [cardVariants, setCardVariants] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of PRODUCTS) {
      initial[p.id] = p.variants[0].id;
    }
    return initial;
  });

  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [specToggledIds, setSpecToggledIds] = useState<Record<string, boolean>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailSpecView, setDetailSpecView] = useState(false);
  const [customReviews, setCustomReviews] = useState<Record<string, ProductReview[]>>({});
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revAuthor, setRevAuthor] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');

  // Track horizontal touch swipe per card for studio <-> blueprint spec toggle
  const touchStartXRef = useRef<Record<string, number>>({});
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const detailReviewsSectionRef = useRef<HTMLDivElement | null>(null);

  const openDetailModal = (product: Product) => {
    setDetailProduct(product);
    setDetailQty(1);
    setDetailSpecView(false);
    setReviewFormOpen(false);
  };

  // Auto-advance hero featured slider every 4.5s unless hovered or reduced-motion
  useEffect(() => {
    if (heroHovered || heroSlides.length <= 1) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % heroSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [heroHovered, heroSlides.length, heroIndex]);

  useEffect(() => {
    if (!detailProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailProduct(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailProduct]);

  useEffect(() => {
    if (!filterSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterSheetOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        window.innerWidth >= 640 &&
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(e.target as Node)
      ) {
        setFilterSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [filterSheetOpen]);

  const heroProduct = heroSlides[heroIndex] ?? PRODUCTS[0];
  const heroVariantId = cardVariants[heroProduct.id] ?? heroProduct.variants[0].id;
  const heroVariant =
    heroProduct.variants.find((v) => v.id === heroVariantId) ?? heroProduct.variants[0];
  const heroPrice = heroProduct.price + (heroVariant.priceDelta ?? 0);
  const heroMrp = heroProduct.mrp + (heroVariant.priceDelta ?? 0);
  const heroDiscountPct = getDiscountPercent(heroPrice, heroMrp);

  const goHeroPrev = () => {
    setHeroIndex((idx) => (idx - 1 + heroSlides.length) % heroSlides.length);
  };

  const goHeroNext = () => {
    setHeroIndex((idx) => (idx + 1) % heroSlides.length);
  };

  const triggerLoadingPreview = () => {
    setFilterSheetOpen(false);
    setIsLoading(true);
    window.setTimeout(() => {
      setIsLoading(false);
    }, 550);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = PRODUCTS.filter((product) => {
      if (selectedCategory === 'Saved') {
        if (!wishlistIds.includes(product.id)) return false;
      } else if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }

      if (priceBand === 'under-1500' && product.price >= 1500) return false;
      if (priceBand === '1500-4000' && (product.price < 1500 || product.price > 4000)) {
        return false;
      }
      if (priceBand === 'above-4000' && product.price <= 4000) return false;

      if (q) {
        const hay =
          `${product.brand} ${product.name} ${product.subtitle} ${product.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'discount-desc') {
      sorted.sort(
        (a, b) => getDiscountPercent(b.price, b.mrp) - getDiscountPercent(a.price, a.mrp)
      );
    }
    return sorted;
  }, [selectedCategory, priceBand, searchQuery, sortBy, wishlistIds]);

  const handleCardAdd = (product: Product) => {
    const variantId = cardVariants[product.id] ?? product.variants[0].id;
    onAddToBag(product.id, variantId, 1);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === product.id ? null : cur));
    }, 1800);
  };

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setPriceBand('all');
    setSearchQuery('');
    setSortBy('featured');
  };

  const activeToolbarFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (priceBand !== 'all' ? 1 : 0) +
    (sortBy !== 'featured' ? 1 : 0);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    priceBand !== 'all' ||
    searchQuery.trim() !== '' ||
    sortBy !== 'featured';

  const activePriceLabel = PRICE_OPTIONS.find((p) => p.id === priceBand)?.label;
  const activeSortLabel = SORT_OPTIONS.find((s) => s.id === sortBy)?.label;

  return (
    <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* Editorial Hero Showcase with Auto-Sliding Featured Products Carousel */}
      <section
        aria-label="Featured studio objects slider"
        aria-roledescription="carousel"
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        className="relative bg-[#FF5030] border border-[#191914]/15 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
      >
        {/* Side B Acid-Lime Offer Sticker Seal */}
        <div
          aria-hidden="true"
          className="hidden sm:grid place-content-center text-center absolute right-3.5 top-3.5 z-20 w-[72px] h-[72px] rounded-full bg-[#E1FA5A] border-2 border-dashed border-[#191914] outline-4 outline-[#E1FA5A] text-[#191914] rotate-12 pointer-events-none select-none shadow-sm"
        >
          <span className="font-mono text-[8px] font-bold leading-tight uppercase">Save</span>
          <strong className="font-display font-black text-xl leading-none tracking-[-0.06em]">
            {heroDiscountPct}%
          </strong>
          <span className="font-mono text-[8px] font-bold leading-tight uppercase">Off</span>
        </div>

        <div className="lg:col-span-6 hero-halftone relative p-5 sm:p-7 sm:pr-24 lg:px-9 lg:py-8 flex flex-col justify-center gap-6 text-[#191914]">
          {/* Subtle architectural registration marks */}
          <span
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute top-3.5 left-3.5 w-2.5 h-2.5 border-t border-l border-[#191914]/30"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute bottom-3.5 left-3.5 w-2.5 h-2.5 border-b border-l border-[#191914]/30"
          />

          <h1
            className="text-[#191914]"
            style={{ fontSize: 'clamp(2.15rem, 4.4vw, 3.95rem)', lineHeight: 0.94 }}
          >
            <span className="block font-display font-black tracking-[-0.045em]">
              Tactile
            </span>
            <span className="flex items-center gap-3 sm:gap-4 my-0.5 sm:my-1">
              <span className="font-editorial italic font-medium text-[#F8F6EF] tracking-[-0.02em] whitespace-nowrap drop-shadow-[0_1px_0_rgba(25,25,20,0.14)]">
                objects for
              </span>
              <span
                aria-hidden="true"
                className="h-[1.5px] flex-1 max-w-[92px] sm:max-w-[140px] bg-[#191914]/30 mt-1.5"
              />
            </span>
            <span className="flex flex-wrap items-baseline gap-x-[0.22em] font-display font-black tracking-[-0.03em]">
              <span>quieter</span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <span className="relative inline-block">
                  <span className="relative z-10">rooms</span>
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[0.07em] h-[0.13em] bg-[#E1FA5A] z-0"
                  />
                </span>
                <span className="text-[#F8F6EF]">.</span>
              </span>
            </span>
          </h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="#catalog-grid"
              className="group inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#F8F6EF] hover:bg-[#E1FA5A] text-[#191914] border border-[#191914] shadow-[3px_3px_0_#191914] hover:shadow-[1px_1px_0_#191914] hover:translate-x-[2px] hover:translate-y-[2px] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none text-xs sm:text-sm font-bold rounded-full transition-all duration-150 whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>Browse 14 Objects</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* Right Column: Auto-Sliding Featured Product Stage */}
        <div
          className="lg:col-span-6 relative min-h-[220px] sm:min-h-[260px] bg-[#EFECE0] border-t lg:border-t-0 lg:border-l border-[#191914]/15 flex flex-col"
          onTouchStart={(e) => {
            heroTouchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = heroTouchStartXRef.current;
            const endX = e.changedTouches[0]?.clientX ?? 0;
            if (startX !== null && Math.abs(endX - startX) >= 36) {
              if (endX < startX) {
                goHeroNext();
              } else {
                goHeroPrev();
              }
            }
            heroTouchStartXRef.current = null;
          }}
        >
          {/* Top Slide Counter Badge + Next Button */}
          <div className="px-3.5 pt-2.5 pb-0 flex items-center justify-start gap-2 z-10">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F8F6EF]/95 border border-[#CBC9BE] font-mono text-[11px] font-bold text-[#191914]">
              <span data-testid="hero-slide-counter" className="tabular-nums">
                {String(heroIndex + 1).padStart(2, '0')} / {String(heroSlides.length).padStart(2, '0')}
              </span>
              <span aria-hidden="true" className="text-[#98978E]">·</span>
              <span className="uppercase tracking-wider text-[#595951]">
                {heroProduct.editionTag || heroProduct.category}
              </span>
            </div>
            <button
              type="button"
              onClick={goHeroNext}
              aria-label="Next featured product"
              data-testid="hero-slide-next"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F8F6EF]/95 hover:bg-[#E1FA5A] border border-[#CBC9BE] hover:border-[#191914] font-mono text-[11px] font-bold text-[#191914] transition-colors cursor-pointer min-h-[32px]"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Clickable Active Slide Artwork */}
          <button
            key={heroProduct.id}
            type="button"
            onClick={() => openDetailModal(heroProduct)}
            aria-label={`Inspect ${heroProduct.name}`}
            className="flex-1 relative min-h-[160px] sm:min-h-[190px] w-full text-left cursor-pointer animate-gentle-rise"
          >
            <ProductArtwork
              shape={heroProduct.artwork}
              primaryHex={heroVariant.swatchHex}
              accentHex={heroVariant.accentHex}
              dimensions={heroProduct.dimensions}
              weight={heroProduct.weight}
              className="h-full min-h-[160px] sm:min-h-[190px]"
            />
          </button>

          {/* Bottom Slide Info, Dots & Finish Swatches */}
          <div className="px-3.5 sm:px-4 py-2 bg-[#F8F6EF]/95 border-t border-[#CBC9BE] space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="min-w-0">
                <p
                  data-testid="hero-slide-title"
                  className="text-xs sm:text-sm font-bold text-[#191914] truncate"
                >
                  {heroProduct.name}
                </p>
                <p className="text-[11px] text-[#595951] truncate">
                  {heroProduct.brand} · {heroVariant.label} ·{' '}
                  <span className="font-mono font-bold text-[#191914]">{formatINR(heroPrice)}</span>
                </p>
              </div>

              <div className="flex items-center gap-0.5 shrink-0" role="group" aria-label="Hero finish preview">
                {heroProduct.variants.map((variant) => {
                  const selected = variant.id === heroVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() =>
                        setCardVariants((prev) => ({
                          ...prev,
                          [heroProduct.id]: variant.id,
                        }))
                      }
                      aria-label={`Preview ${heroProduct.name} in ${variant.label}`}
                      aria-pressed={selected}
                      className="w-9 h-9 -m-1 inline-flex items-center justify-center cursor-pointer rounded-full"
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full border transition-transform block ${
                          selected
                            ? 'border-[#191914] ring-2 ring-[#FF5030] ring-offset-1 scale-105'
                            : 'border-[#98978E] hover:scale-105'
                        }`}
                        style={{ backgroundColor: variant.swatchHex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slide Selector Dots */}
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label="Choose featured product slide"
            >
              {heroSlides.map((slide, idx) => {
                const active = idx === heroIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show ${slide.name} (${idx + 1} of ${heroSlides.length})`}
                    onClick={() => setHeroIndex(idx)}
                    className="py-1.5 flex-1 cursor-pointer flex items-center"
                  >
                    <span
                      className={`h-1.5 w-full rounded-full transition-all ${
                        active ? 'bg-[#FF5030]' : 'bg-[#CBC9BE] hover:bg-[#98978E]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* De-cluttered Catalog Controls Toolbar */}
      <section id="catalog-grid" aria-label="Product catalog" className="space-y-5">
        <div className="space-y-3 pb-3.5 border-b border-[#CBC9BE]">
          {/* Row 1: Spacious Search + Unified Filter & Sort Trigger (Categories, Price Band, Sort) */}
          <div className="flex items-center justify-between gap-2.5 w-full">
            <div className="relative flex-1 sm:max-w-md min-w-0">
                <label htmlFor="catalog-search" className="sr-only">
                  Search products
                </label>
                <Search
                  className="w-4 h-4 text-[#595951] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="catalog-search"
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search objects, brands..."
                  className="w-full pl-11 pr-11 py-2.5 text-base sm:text-sm bg-white border border-[#CBC9BE] focus:border-[#191914] rounded-full text-[#191914] placeholder:text-[#737268] min-h-[44px] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[#595951] hover:text-[#191914] cursor-pointer rounded-full"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Consolidated Filter & Sort Drawer/Popover Trigger */}
              <div className="relative shrink-0" ref={filterPopoverRef}>
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen((v) => !v)}
                  aria-expanded={filterSheetOpen}
                  aria-controls="catalog-filter-panel"
                  data-testid="filter-sort-trigger"
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[44px] whitespace-nowrap active:scale-[0.98] ${
                    activeToolbarFilterCount > 0 || filterSheetOpen
                      ? 'bg-[#E1FA5A] border-[#191914] text-[#191914]'
                      : 'bg-white border-[#CBC9BE] text-[#191914] hover:border-[#191914]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Filter &amp; Sort</span>
                  {activeToolbarFilterCount > 0 && (
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-[#191914] text-[#E1FA5A] tabular-nums">
                      {activeToolbarFilterCount}
                    </span>
                  )}
                </button>

                {/* Desktop Popover / Mobile Bottom Sheet */}
                {filterSheetOpen && (
                  <>
                    <div
                      className="sm:hidden fixed inset-0 z-50 bg-[#101008]/60 backdrop-blur-[2px]"
                      onClick={() => setFilterSheetOpen(false)}
                      aria-hidden="true"
                    />
                    <div
                      id="catalog-filter-panel"
                      role="dialog"
                      aria-label="Filter and sort catalog"
                      data-testid="filter-sort-panel"
                      className="fixed inset-x-0 bottom-0 z-50 sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-0 sm:top-[calc(100%+0.5rem)] w-full sm:w-[360px] bg-white border border-[#CBC9BE] sm:rounded-2xl rounded-t-3xl shadow-2xl overflow-hidden animate-gentle-rise"
                    >
                      <div className="w-10 h-1.5 bg-[#CBC9BE] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden" />

                      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#CBC9BE] bg-[#F8F6EF]">
                        <span className="font-display font-black text-sm tracking-[-0.02em] text-[#191914]">
                          Filter &amp; Sort
                        </span>
                        <button
                          type="button"
                          onClick={() => setFilterSheetOpen(false)}
                          aria-label="Close filter panel"
                          className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center text-[#191914] hover:bg-[#E1FA5A] cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="p-5 space-y-5 max-h-[75dvh] overflow-y-auto">
                        {/* Category Selection (All / Audio / Lighting / Desk / Objects / Saved) */}
                        <div className="space-y-2.5">
                          <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951]">
                            Category &amp; Collection
                          </span>
                          <div
                            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                            role="radiogroup"
                            aria-label="Filter by category inside panel"
                          >
                            {CATEGORIES.map((category) => {
                              const active = selectedCategory === category;
                              const label =
                                category === 'Saved'
                                  ? `Saved (${wishlistIds.length})`
                                  : category;
                              return (
                                <button
                                  key={category}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setSelectedCategory(category)}
                                  className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer min-h-[40px] ${
                                    active
                                      ? 'bg-[#191914] border-[#191914] text-[#F8F6EF]'
                                      : 'bg-[#F8F6EF] border-[#CBC9BE] text-[#191914] hover:border-[#191914]'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Price Band */}
                        <div className="space-y-2.5">
                          <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951]">
                            Price Band
                          </span>
                          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Filter by price">
                            {PRICE_OPTIONS.map((opt) => {
                              const active = priceBand === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setPriceBand(opt.id)}
                                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition-all cursor-pointer min-h-[44px] ${
                                    active
                                      ? 'bg-[#191914] border-[#191914] text-[#F8F6EF]'
                                      : 'bg-[#F8F6EF] border-[#CBC9BE] text-[#191914] hover:border-[#191914]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Sort Order */}
                        <div className="space-y-2.5">
                          <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951]">
                            Sort Order
                          </span>
                          <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Sort products">
                            {SORT_OPTIONS.map((opt) => {
                              const active = sortBy === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setSortBy(opt.id)}
                                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer min-h-[44px] ${
                                    active
                                      ? 'bg-[#E1FA5A]/45 border-[#191914] text-[#191914]'
                                      : 'bg-white border-[#CBC9BE] text-[#595951] hover:border-[#191914] hover:text-[#191914]'
                                  }`}
                                >
                                  <span>{opt.label}</span>
                                  {active && <Check className="w-4 h-4 text-[#191914]" aria-hidden="true" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="pt-3 border-t border-[#ECE9DE] flex items-center justify-between gap-2 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                          <button
                            type="button"
                            onClick={triggerLoadingPreview}
                            aria-label="Refresh catalog"
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#595951] hover:text-[#191914] cursor-pointer min-h-[44px]"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            <span>Refresh</span>
                          </button>
                          <div className="flex items-center gap-2">
                            {hasActiveFilters && (
                              <button
                                type="button"
                                onClick={resetAllFilters}
                                className="px-3.5 py-2 text-xs font-semibold text-[#191914] hover:underline cursor-pointer min-h-[44px]"
                              >
                                Reset
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setFilterSheetOpen(false)}
                              className="px-5 py-2 bg-[#191914] text-[#F8F6EF] text-xs font-bold rounded-full cursor-pointer min-h-[44px]"
                            >
                              Show {filteredProducts.length}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
          </div>

          {/* Row 2: Calm Metadata Strip + Removable Active Filter Tags */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#595951]">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Showing{' '}
                <strong className="text-[#191914] font-mono tabular-nums">
                  {filteredProducts.length}
                </strong>{' '}
                of <span className="font-mono tabular-nums">{PRODUCTS.length}</span> studio objects
              </span>

              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE0] border border-[#CBC9BE] text-[#191914] font-medium hover:border-[#191914] cursor-pointer"
                >
                  <span>
                    {selectedCategory === 'Saved'
                      ? `Saved (${wishlistIds.length})`
                      : selectedCategory}
                  </span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}

              {priceBand !== 'all' && activePriceLabel && (
                <button
                  type="button"
                  onClick={() => setPriceBand('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE0] border border-[#CBC9BE] text-[#191914] font-medium hover:border-[#191914] cursor-pointer"
                >
                  <span>{activePriceLabel}</span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}

              {sortBy !== 'featured' && activeSortLabel && (
                <button
                  type="button"
                  onClick={() => setSortBy('featured')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE0] border border-[#CBC9BE] text-[#191914] font-medium hover:border-[#191914] cursor-pointer"
                >
                  <span>{activeSortLabel}</span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[#191914] underline decoration-[#FF5030] decoration-2 underline-offset-4 font-semibold cursor-pointer min-h-[44px] px-2 -my-2 inline-flex items-center"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeleton State */}
        {isLoading ? (
          <div
            aria-label="Loading products"
            data-testid="catalog-skeleton"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#CBC9BE] rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EFECE0]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#EFECE0] rounded" />
                  <div className="h-5 w-4/5 bg-[#EFECE0] rounded" />
                  <div className="h-3 w-full bg-[#F8F6EF] rounded" />
                  <div className="flex gap-2 pt-1">
                    <div className="w-5 h-5 rounded-full bg-[#EFECE0]" />
                    <div className="w-5 h-5 rounded-full bg-[#EFECE0]" />
                  </div>
                  <div className="h-10 w-full bg-[#EFECE0] rounded-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          /* Empty State */
          <div
            data-testid="catalog-empty"
            className="bg-white border border-[#CBC9BE] rounded-2xl py-16 px-6 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-full vinyl-ring-mark" aria-hidden="true" />
            <p className="font-display font-bold text-2xl tracking-[-0.04em] text-[#191914]">
              {selectedCategory === 'Saved'
                ? 'No saved items in your wishlist yet'
                : 'No objects match your current filters'}
            </p>
            <p className="text-sm text-[#595951] max-w-md mx-auto">
              {selectedCategory === 'Saved'
                ? 'Tap the heart icon on any studio object to keep track of finishes you love.'
                : 'Try adjusting your price band, search term, or category filter.'}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#191914] hover:-translate-y-0.5 text-[#F8F6EF] text-sm font-semibold rounded-full transition-all cursor-pointer min-h-[44px]"
            >
              Show All Objects
            </button>
          </div>
        ) : (
          /* Responsive 1 -> 2 -> 3 -> 4 Column Product Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {filteredProducts.map((product) => {
              const activeVariantId = cardVariants[product.id] ?? product.variants[0].id;
              const activeVariant =
                product.variants.find((v) => v.id === activeVariantId) ?? product.variants[0];
              const effectivePrice = product.price + (activeVariant.priceDelta ?? 0);
              const effectiveMrp = product.mrp + (activeVariant.priceDelta ?? 0);
              const discountPct = getDiscountPercent(effectivePrice, effectiveMrp);
              const isWishlisted = wishlistIds.includes(product.id);
              const isSpecView = hoveredProductId === product.id || !!specToggledIds[product.id];
              const isJustAdded = recentlyAddedId === product.id;

              return (
                <article
                  key={product.id}
                  data-testid={`product-card-${product.id}`}
                  className="group bg-white border border-[#CBC9BE] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_20px_rgba(25,25,20,0.08)]"
                >
                  {/* Visual Frame (Supports Desktop Hover + Mobile Horizontal Swipe between Studio & Blueprint) */}
                  <div
                    className="relative aspect-[4/3] bg-[#EFECE0] overflow-hidden border-b border-[#CBC9BE]"
                    onMouseEnter={() => setHoveredProductId(product.id)}
                    onMouseLeave={() => setHoveredProductId(null)}
                    onTouchStart={(e) => {
                      touchStartXRef.current[product.id] = e.changedTouches[0]?.clientX ?? 0;
                    }}
                    onTouchEnd={(e) => {
                      const startX = touchStartXRef.current[product.id];
                      const endX = e.changedTouches[0]?.clientX ?? 0;
                      if (typeof startX === 'number' && Math.abs(endX - startX) >= 36) {
                        setSpecToggledIds((prev) => ({
                          ...prev,
                          [product.id]: !prev[product.id],
                        }));
                      }
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => openDetailModal(product)}
                      aria-label={`Inspect ${product.name} details and variants`}
                      className="w-full h-full block cursor-pointer text-left transition-transform duration-200 group-hover:scale-[1.015]"
                    >
                      <ProductArtwork
                        shape={product.artwork}
                        primaryHex={activeVariant.swatchHex}
                        accentHex={activeVariant.accentHex}
                        dimensions={product.dimensions}
                        weight={product.weight}
                        viewMode={isSpecView ? 'blueprint' : 'studio'}
                      />
                    </button>

                    {/* Touch-friendly Spec / Blueprint Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        setSpecToggledIds((prev) => ({
                          ...prev,
                          [product.id]: !prev[product.id],
                        }))
                      }
                      aria-pressed={!!specToggledIds[product.id]}
                      aria-label={`Toggle blueprint specs for ${product.name}`}
                      className="absolute top-1.5 left-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border transition-colors ${
                          specToggledIds[product.id]
                            ? 'bg-[#E1FA5A] text-[#191914] border-[#191914]'
                            : 'bg-[#F8F6EF]/95 text-[#191914] border-[#CBC9BE]'
                        }`}
                      >
                        <Ruler className="w-3 h-3" aria-hidden="true" />
                        <span>Spec</span>
                      </span>
                    </button>

                    {/* Subtle Studio/Blueprint View Indicator Dots */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#F8F6EF]/80 backdrop-blur-[2px]"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          !isSpecView ? 'bg-[#191914]' : 'bg-[#98978E]'
                        }`}
                      />
                      <span
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          isSpecView ? 'bg-[#FF5030]' : 'bg-[#98978E]'
                        }`}
                      />
                    </div>

                    {/* Wishlist button (44x44 touch target) */}
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={
                        isWishlisted
                          ? `Remove ${product.name} from wishlist`
                          : `Save ${product.name} to wishlist`
                      }
                      aria-pressed={isWishlisted}
                      className="absolute top-1.5 right-1.5 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-full bg-[#F8F6EF]/95 border border-[#CBC9BE] flex items-center justify-center text-[#191914] hover:text-[#FF5030] transition-colors">
                        <Heart
                          className={`w-4 h-4 ${isWishlisted ? 'fill-[#FF5030] text-[#FF5030]' : ''}`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      {/* Unboxed brand + category metadata */}
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#595951] uppercase tracking-[0.06em] font-semibold">
                        <span>{product.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.category}</span>
                        {product.editionTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#AF2411]">{product.editionTag}</span>
                          </>
                        )}
                      </div>

                      <h2 className="font-display font-bold text-lg tracking-[-0.03em] text-[#191914] leading-snug">
                        <button
                          type="button"
                          onClick={() => openDetailModal(product)}
                          className="text-left hover:text-[#FF5030] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h2>
                      <p className="text-xs text-[#595951] line-clamp-2">{product.subtitle}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-mono text-[#595951]">
                        <span className="inline-flex items-center gap-1 font-bold text-[#191914]">
                          <Star className="w-3 h-3 fill-[#FF5030] text-[#FF5030]" aria-hidden="true" />
                          <span>{product.rating.toFixed(1)}</span>
                          <span className="font-normal text-[#737268]">({product.reviewCount})</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{product.dimensions}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.weight}</span>
                      </div>
                    </div>

                    {/* Inline Variant Swatches (>=44x44px hitboxes) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#595951]">
                          Finish:{' '}
                          <strong className="text-[#191914] font-semibold">
                            {activeVariant.label}
                          </strong>
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-0.5"
                        role="group"
                        aria-label={`Choose finish for ${product.name}`}
                      >
                        {product.variants.map((variant) => {
                          const isSelected = variant.id === activeVariant.id;
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              onClick={() =>
                                setCardVariants((prev) => ({
                                  ...prev,
                                  [product.id]: variant.id,
                                }))
                              }
                              aria-label={`${product.name} — ${variant.label}`}
                              aria-pressed={isSelected}
                              className="w-11 h-11 -my-2 -ml-2 first:-ml-2.5 flex items-center justify-center cursor-pointer rounded-full"
                            >
                              <span
                                className={`w-6 h-6 rounded-full border transition-transform block ${
                                  isSelected
                                    ? 'border-[#191914] ring-2 ring-[#FF5030] ring-offset-1 scale-105'
                                    : 'border-[#98978E] hover:scale-105'
                                }`}
                                style={{ backgroundColor: variant.swatchHex }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pricing & Actions */}
                    <div className="pt-3 border-t border-[#E6E3D7] space-y-3">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <span className="font-mono font-bold text-base text-[#191914] tabular-nums">
                          {formatINR(effectivePrice)}
                        </span>
                        <span className="font-mono text-xs text-[#737268] line-through tabular-nums">
                          {formatINR(effectiveMrp)}
                        </span>
                        {discountPct > 0 && (
                          <span className="font-mono text-xs font-bold text-[#176342] tabular-nums">
                            {discountPct}% off
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCardAdd(product)}
                          className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-full transition-all cursor-pointer min-h-[44px] whitespace-nowrap active:scale-[0.98] ${
                            isJustAdded
                              ? 'bg-[#E1FA5A] text-[#191914] border border-[#191914]'
                              : 'bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF]'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Added to Bag</span>
                            </>
                          ) : (
                            <span>Add to Bag</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openDetailModal(product)}
                          aria-label={`View description, dimensions and reviews for ${product.name}`}
                          className="px-3.5 py-2.5 text-xs font-semibold text-[#191914] bg-transparent hover:bg-[#E1FA5A] border border-[#98978E] rounded-full transition-all cursor-pointer min-h-[44px] whitespace-nowrap shrink-0 active:scale-[0.98]"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Rich Product Details, Dimensions, Specs & Reviews Sheet Modal */}
      {detailProduct && (
        <div
          onClick={() => setDetailProduct(null)}
          className="fixed inset-0 z-50 bg-[#101008]/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="variant-sheet-title"
          data-testid="product-detail-modal"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full sm:max-w-3xl sm:rounded-2xl rounded-t-3xl border border-[#CBC9BE] overflow-hidden shadow-2xl max-h-[90dvh] flex flex-col animate-gentle-rise"
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="w-10 h-1.5 bg-[#CBC9BE] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden shrink-0" />

            <div className="flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4 border-b border-[#CBC9BE] bg-[#F8F6EF] shrink-0">
              <div className="flex items-center gap-2 font-mono text-xs text-[#595951] uppercase tracking-[0.08em] font-bold">
                <span>
                  {detailProduct.brand} · {detailProduct.category}
                </span>
                {detailProduct.editionTag && (
                  <span className="px-2 py-0.5 rounded bg-[#E1FA5A] text-[#191914] text-[10px]">
                    {detailProduct.editionTag}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                aria-label="Close product details"
                className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-[#191914] hover:bg-[#E1FA5A] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {(() => {
              const selectedVarId =
                cardVariants[detailProduct.id] ?? detailProduct.variants[0].id;
              const selectedVar =
                detailProduct.variants.find((v) => v.id === selectedVarId) ??
                detailProduct.variants[0];
              const vPrice = detailProduct.price + (selectedVar.priceDelta ?? 0);
              const vMrp = detailProduct.mrp + (selectedVar.priceDelta ?? 0);
              const vDiscount = getDiscountPercent(vPrice, vMrp);
              const extraReviews = customReviews[detailProduct.id] ?? [];
              const allReviews = [...extraReviews, ...detailProduct.reviews];
              const displayReviewCount = detailProduct.reviewCount + extraReviews.length;

              const handleSubmitReview = (e: React.FormEvent) => {
                e.preventDefault();
                if (!revAuthor.trim() || !revTitle.trim() || !revBody.trim()) return;
                const newRev: ProductReview = {
                  id: `rev-custom-${Date.now()}`,
                  author: revAuthor.trim(),
                  city: revCity.trim() || 'India',
                  rating: revRating,
                  variantLabel: selectedVar.label,
                  date: new Date().toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  }),
                  title: revTitle.trim(),
                  body: revBody.trim(),
                };
                setCustomReviews((prev) => ({
                  ...prev,
                  [detailProduct.id]: [newRev, ...(prev[detailProduct.id] ?? [])],
                }));
                setRevAuthor('');
                setRevCity('');
                setRevTitle('');
                setRevBody('');
                setRevRating(5);
                setReviewFormOpen(false);
              };

              return (
                <>
                  <div className="flex-1 overflow-y-auto overscroll-contain">
                    <div className="grid grid-cols-1 sm:grid-cols-12">
                      {/* Left Visual + Quick Dimension Callout */}
                      <div className="sm:col-span-5 bg-[#EFECE0] border-b sm:border-b-0 sm:border-r border-[#CBC9BE] flex flex-col">
                        <div className="relative aspect-[4/3] w-full">
                          <ProductArtwork
                            shape={detailProduct.artwork}
                            primaryHex={selectedVar.swatchHex}
                            accentHex={selectedVar.accentHex}
                            dimensions={detailProduct.dimensions}
                            weight={detailProduct.weight}
                            viewMode={detailSpecView ? 'blueprint' : 'studio'}
                          />
                          <button
                            type="button"
                            onClick={() => setDetailSpecView((v) => !v)}
                            className={`absolute top-3 left-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                              detailSpecView
                                ? 'bg-[#E1FA5A] border-[#191914] text-[#191914]'
                                : 'bg-[#F8F6EF]/95 border-[#CBC9BE] text-[#191914] hover:border-[#191914]'
                            }`}
                          >
                            <Ruler className="w-3 h-3" aria-hidden="true" />
                            <span>{detailSpecView ? 'Studio View' : 'Blueprint Specs'}</span>
                          </button>
                        </div>

                        <div className="p-4 sm:p-5 border-t border-[#CBC9BE] bg-[#F8F6EF] space-y-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#595951]">Dimensions</span>
                            <span className="font-mono font-bold text-[#191914]">
                              {detailProduct.dimensions}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#595951]">Net Weight</span>
                            <span className="font-mono font-bold text-[#191914]">
                              {detailProduct.weight}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#595951]">Origin</span>
                            <span className="font-medium text-[#191914] text-right">
                              {detailProduct.origin}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#595951]">Warranty</span>
                            <span className="font-medium text-[#176342] text-right">
                              {detailProduct.warranty}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Description, Price, Variants, Specs, In the Box & Reviews */}
                      <div className="sm:col-span-7 p-5 sm:p-6 space-y-6">
                        {/* Title + Rating + Price */}
                        <div className="space-y-3">
                          <div>
                            <h2
                              id="variant-sheet-title"
                              className="font-display font-black text-2xl sm:text-3xl tracking-[-0.04em] text-[#191914]"
                            >
                              {detailProduct.name}
                            </h2>
                            <p className="text-sm text-[#595951] mt-1">{detailProduct.subtitle}</p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono font-bold text-xl text-[#191914] tabular-nums">
                                {formatINR(vPrice)}
                              </span>
                              <span className="font-mono text-sm text-[#737268] line-through tabular-nums">
                                {formatINR(vMrp)}
                              </span>
                              {vDiscount > 0 && (
                                <span className="font-mono text-xs font-bold text-[#176342] tabular-nums">
                                  {vDiscount}% off
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                detailReviewsSectionRef.current?.scrollIntoView({
                                  behavior: 'smooth',
                                  block: 'start',
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F8F6EF] border border-[#CBC9BE] hover:border-[#191914] text-xs font-mono font-bold text-[#191914] cursor-pointer"
                            >
                              <Star
                                className="w-3.5 h-3.5 fill-[#FF5030] text-[#FF5030]"
                                aria-hidden="true"
                              />
                              <span>{detailProduct.rating.toFixed(1)}</span>
                              <span className="text-[#595951] font-normal">
                                ({displayReviewCount} reviews)
                              </span>
                            </button>
                          </div>

                          {/* Full Editorial Description */}
                          <p
                            data-testid="detail-description"
                            className="text-sm text-[#191914]/90 leading-relaxed pt-1"
                          >
                            {detailProduct.description}
                          </p>
                        </div>

                        {/* Finish Variant Picker */}
                        <div className="space-y-2 pt-4 border-t border-[#ECE9DE]">
                          <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951]">
                            Select Finish Variant
                          </span>
                          <div className="grid grid-cols-1 gap-2">
                            {detailProduct.variants.map((variant) => {
                              const active = variant.id === selectedVar.id;
                              const deltaText = variant.priceDelta
                                ? ` (+${formatINR(variant.priceDelta)})`
                                : '';
                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() =>
                                    setCardVariants((prev) => ({
                                      ...prev,
                                      [detailProduct.id]: variant.id,
                                    }))
                                  }
                                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer min-h-[44px] ${
                                    active
                                      ? 'border-[#191914] bg-[#E1FA5A]/35 font-semibold text-[#191914]'
                                      : 'border-[#CBC9BE] bg-white text-[#595951] hover:border-[#191914]'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    <span
                                      className="w-4 h-4 rounded-full border border-[#98978E]"
                                      style={{ backgroundColor: variant.swatchHex }}
                                    />
                                    <span>
                                      {variant.label}
                                      {deltaText}
                                    </span>
                                  </span>
                                  <span className="font-mono text-xs text-[#595951]">
                                    {variant.skuSuffix}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Detailed Specifications, Materials & In The Box */}
                        <div
                          data-testid="detail-specs-section"
                          className="space-y-3 pt-4 border-t border-[#ECE9DE]"
                        >
                          <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951] flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#FF5030]" aria-hidden="true" />
                            <span>Dimensions, Materials &amp; Specifications</span>
                          </h3>
                          <dl className="grid grid-cols-1 gap-2.5 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl p-4 text-xs">
                            <div>
                              <dt className="text-[#595951] font-medium">Technical Highlights</dt>
                              <dd className="text-[#191914] font-semibold mt-0.5">
                                {detailProduct.specs}
                              </dd>
                            </div>
                            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#ECE9DE]">
                              <div>
                                <dt className="text-[#595951]">Dimensions (L × W × H)</dt>
                                <dd className="font-mono font-bold text-[#191914] mt-0.5">
                                  {detailProduct.dimensions}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#595951]">Weight</dt>
                                <dd className="font-mono font-bold text-[#191914] mt-0.5">
                                  {detailProduct.weight}
                                </dd>
                              </div>
                            </div>
                            <div className="pt-2 border-t border-[#ECE9DE]">
                              <dt className="text-[#595951]">Materials &amp; Finish</dt>
                              <dd className="text-[#191914] font-medium mt-0.5">
                                {detailProduct.materials}
                              </dd>
                            </div>
                            <div className="pt-2 border-t border-[#ECE9DE] flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[#595951]">
                                <MapPin className="w-3.5 h-3.5 text-[#FF5030]" aria-hidden="true" />
                                <span>{detailProduct.origin}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#176342] font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{detailProduct.warranty}</span>
                              </span>
                            </div>
                          </dl>

                          <div className="space-y-1.5 pt-1">
                            <h4 className="text-xs font-bold text-[#191914] flex items-center gap-1.5">
                              <Package className="w-3.5 h-3.5 text-[#595951]" aria-hidden="true" />
                              <span>What&apos;s in the Box</span>
                            </h4>
                            <ul className="space-y-1 text-xs text-[#595951] list-disc pl-4">
                              {detailProduct.inBox.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Simulated Customer Reviews Section */}
                        <div
                          ref={detailReviewsSectionRef}
                          data-testid="detail-reviews-section"
                          className="space-y-3.5 pt-4 border-t border-[#ECE9DE]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#595951]">
                                Customer Reviews ({displayReviewCount} simulated ratings)
                              </h3>
                              <div className="flex items-center gap-2 mt-1">
                                <div className="flex items-center gap-0.5 text-[#FF5030]">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-4 h-4 ${
                                        s <= Math.round(detailProduct.rating)
                                          ? 'fill-[#FF5030] text-[#FF5030]'
                                          : 'text-[#CBC9BE]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  ))}
                                </div>
                                <span className="font-mono text-sm font-bold text-[#191914]">
                                  {detailProduct.rating.toFixed(1)} out of 5
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setReviewFormOpen((v) => !v)}
                              className="px-3.5 py-2 rounded-full border border-[#98978E] hover:border-[#191914] hover:bg-[#E1FA5A] text-xs font-bold text-[#191914] transition-colors cursor-pointer min-h-[38px]"
                            >
                              {reviewFormOpen ? 'Cancel Review' : 'Write a Review'}
                            </button>
                          </div>

                          {reviewFormOpen && (
                            <form
                              onSubmit={handleSubmitReview}
                              className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl space-y-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  required
                                  value={revAuthor}
                                  onChange={(e) => setRevAuthor(e.target.value)}
                                  placeholder="Your Name"
                                  className="px-3 py-2 bg-white border border-[#CBC9BE] rounded-lg text-xs text-[#191914] min-h-[40px]"
                                />
                                <input
                                  type="text"
                                  value={revCity}
                                  onChange={(e) => setRevCity(e.target.value)}
                                  placeholder="City (e.g. Pune)"
                                  className="px-3 py-2 bg-white border border-[#CBC9BE] rounded-lg text-xs text-[#191914] min-h-[40px]"
                                />
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-[#595951]">Rating:</span>
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRevRating(star)}
                                    aria-label={`Rate ${star} stars`}
                                    className="p-1 cursor-pointer"
                                  >
                                    <Star
                                      className={`w-4 h-4 ${
                                        star <= revRating
                                          ? 'fill-[#FF5030] text-[#FF5030]'
                                          : 'text-[#CBC9BE]'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                              <input
                                type="text"
                                required
                                value={revTitle}
                                onChange={(e) => setRevTitle(e.target.value)}
                                placeholder="Review headline"
                                className="w-full px-3 py-2 bg-white border border-[#CBC9BE] rounded-lg text-xs text-[#191914] min-h-[40px]"
                              />
                              <textarea
                                required
                                rows={2}
                                value={revBody}
                                onChange={(e) => setRevBody(e.target.value)}
                                placeholder="Share notes on finish quality, dimensions, or performance..."
                                className="w-full px-3 py-2 bg-white border border-[#CBC9BE] rounded-lg text-xs text-[#191914]"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2 bg-[#191914] text-[#F8F6EF] text-xs font-bold rounded-full cursor-pointer min-h-[38px]"
                              >
                                Post Simulated Review
                              </button>
                            </form>
                          )}

                          <div className="space-y-2.5">
                            {allReviews.map((review) => (
                              <article
                                key={review.id}
                                className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <div className="flex items-center gap-0.5 text-[#FF5030]">
                                      {[1, 2, 3, 4, 5].map((s) => (
                                        <Star
                                          key={s}
                                          className={`w-3 h-3 ${
                                            s <= review.rating
                                              ? 'fill-[#FF5030] text-[#FF5030]'
                                              : 'text-[#CBC9BE]'
                                          }`}
                                          aria-hidden="true"
                                        />
                                      ))}
                                    </div>
                                    <span className="text-xs font-bold text-[#191914]">
                                      {review.title}
                                    </span>
                                  </div>
                                  <span className="font-mono text-[11px] text-[#737268]">
                                    {review.date}
                                  </span>
                                </div>
                                <p className="text-xs text-[#595951] leading-relaxed">
                                  {review.body}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#595951]">
                                  <span className="font-semibold text-[#191914]">
                                    {review.author}
                                  </span>
                                  <span>· {review.city}</span>
                                  <span className="px-2 py-0.5 rounded bg-white border border-[#CBC9BE] font-mono text-[10px]">
                                    {review.variantLabel}
                                  </span>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pinned Sheet Bottom CTA Bar (Thumb Zone + Safe Area) */}
                  <div className="shrink-0 border-t border-[#CBC9BE] bg-[#F8F6EF] px-5 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#CBC9BE] rounded-full bg-white">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                        className="w-11 h-11 flex items-center justify-center text-base text-[#191914] hover:bg-[#E1FA5A] rounded-l-full cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-bold tabular-nums">
                        {detailQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setDetailQty((q) => Math.min(10, q + 1))}
                        className="w-11 h-11 flex items-center justify-center text-base text-[#191914] hover:bg-[#E1FA5A] rounded-r-full cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onAddToBag(detailProduct.id, selectedVar.id, detailQty);
                        setDetailProduct(null);
                        onGoToBag();
                      }}
                      className="flex-1 px-5 py-3 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[48px] active:scale-[0.98]"
                    >
                      Add {detailQty} to Bag · {formatINR(vPrice * detailQty)}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
