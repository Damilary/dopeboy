"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Product, ProductCategory } from "@/types/commerce";
import ProductCard from "./ProductCard";
import QuickViewDrawer from "./QuickViewDrawer";
import { cn } from "@/lib/utils";
import useFocusTrap from "@/lib/hooks/useFocusTrap";
import {
  DEFAULT_SHOP_SORT,
  filterProductsByCategory,
  parseCategorySlug,
  parseShopSort,
  sortProducts,
  type ShopSort,
} from "@/lib/shop/query";

interface ProductGridProps {
  products: Product[];
  categories?: ProductCategory[];
  initialCategory?: string | null;
  initialSort?: ShopSort;
  contextLabel?: string;
}

const SORT_LABELS: Record<ShopSort, string> = {
  featured: "Featured",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
  newest: "Newest First",
};

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const AUTO_LOAD_LIMIT = 60;
const LOAD_INCREMENT = 20;
const PAGINATION_PAGE_SIZE = 10;
const PRICE_RANGES = [
  { label: "Under ₦15,000", min: 0, max: 15000 },
  { label: "₦15,000 – ₦30,000", min: 15000, max: 30000 },
  { label: "₦30,000 – ₦60,000", min: 30000, max: 60000 },
  { label: "Over ₦60,000", min: 60000, max: Infinity },
];

export default function ProductGrid({
  products,
  categories = [],
  initialCategory = null,
  initialSort = DEFAULT_SHOP_SORT,
  contextLabel = "All Products",
}: ProductGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState<ShopSort>(initialSort);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedPriceRange, setSelectedPriceRange] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [visibleCount, setVisibleCount] = useState(AUTO_LOAD_LIMIT);
  const [activePage, setActivePage] = useState(1);

  const mobileFilterRef = useFocusTrap<HTMLDivElement>(filterOpen, () => setFilterOpen(false));
  const sortRef = useRef<HTMLDivElement>(null);
  const productGridRef = useRef<HTMLDivElement>(null);
  const pageAnchorRefs = useRef(new Map<number, HTMLDivElement>());

  // Close sort dropdown when clicking outside
  useEffect(() => {
    if (!sortOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sortOpen]);

  // Lock body scroll when mobile filter is open
  useEffect(() => {
    if (filterOpen && window.innerWidth < 1024) { // lg breakpoint
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [filterOpen]);

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    selectedSizes.length +
    (selectedPriceRange !== null ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const toggle = <T,>(list: T[], item: T): T[] =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const clearAll = () => {
    setSelectedCategory(null);
    setSelectedSizes([]);
    setSelectedPriceRange(null);
    setInStockOnly(false);
    updateShopQuery({ category: null });
  };

  const updateShopQuery = ({
    category = selectedCategory,
    nextSort = sort,
  }: {
    category?: string | null;
    nextSort?: ShopSort;
  }) => {
    const params = new URLSearchParams(searchParams.toString());

    if (category) params.set("category", category);
    else params.delete("category");

    if (nextSort === DEFAULT_SHOP_SORT) params.delete("sort");
    else params.set("sort", nextSort);

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const selectCategory = (categorySlug: string) => {
    const nextCategory = selectedCategory === categorySlug ? null : categorySlug;
    setSelectedCategory(nextCategory);
    updateShopQuery({ category: nextCategory });
  };

  const selectSort = (nextSort: ShopSort) => {
    setSort(nextSort);
    setSortOpen(false);
    updateShopQuery({ nextSort });
  };

  useEffect(() => {
    setSelectedCategory(parseCategorySlug(searchParams.get("category"), categories));
    setSort(parseShopSort(searchParams.get("sort")));
  }, [categories, searchParams]);

  const filtered = useMemo(() => {
    let result = filterProductsByCategory(products, selectedCategory);
    if (selectedSizes.length > 0) {
      result = result.filter((p) =>
        p.variants.some((v) => v.options?.size && selectedSizes.includes(v.options.size))
      );
    }
    if (selectedPriceRange !== null) {
      const { min, max } = PRICE_RANGES[selectedPriceRange];
      result = result.filter((p) => p.retailPrice >= min && p.retailPrice < max);
    }
    if (inStockOnly) {
      result = result.filter((p) => p.availability !== "out_of_stock");
    }

    return sortProducts(result, sort);
  }, [products, selectedCategory, selectedSizes, selectedPriceRange, inStockOnly, sort]);

  useEffect(() => {
    setVisibleCount(AUTO_LOAD_LIMIT);
    setActivePage(1);
  }, [selectedCategory, selectedSizes, selectedPriceRange, inStockOnly, sort]);

  const visibleProducts = filtered.slice(0, visibleCount);
  const pageCount = Math.ceil(visibleProducts.length / PAGINATION_PAGE_SIZE);

  const goToPage = (page: number) => {
    const safePage = Math.min(Math.max(page, 1), pageCount);
    const target = pageAnchorRefs.current.get(safePage) ?? productGridRef.current;
    const offset = window.innerWidth < 768 ? 136 : 164;
    setActivePage(safePage);
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      document.scrollingElement?.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    }
  };

  useEffect(() => {
    if (pageCount <= 1) return;

    let frame = 0;
    const updateActivePage = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const threshold = window.innerWidth < 768 ? 152 : 180;
        let nextPage = 1;
        for (let page = 1; page <= pageCount; page += 1) {
          const anchor = pageAnchorRefs.current.get(page);
          if (anchor && anchor.getBoundingClientRect().top <= threshold) nextPage = page;
        }
        setActivePage((current) => (current === nextPage ? current : nextPage));
      });
    };

    updateActivePage();
    window.addEventListener("scroll", updateActivePage, { passive: true });
    window.addEventListener("resize", updateActivePage);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActivePage);
      window.removeEventListener("resize", updateActivePage);
    };
  }, [pageCount, visibleProducts.length]);

  // Category list derived from products (fallback if no categories prop)
  const categoryList = useMemo(() => {
    if (categories.length > 0) return categories;
    return Array.from(new Set(products.map((product) => product.category))).map((slug) => ({
      id: slug,
      slug,
      name: slug.replaceAll("-", " "),
    }));
  }, [categories, products]);

  const selectedCategoryName = categoryList.find((category) => category.slug === selectedCategory)?.name;
  const navigationLabel = selectedCategoryName ?? contextLabel;

  const FilterPanel = () => (
    <div className="flex flex-col gap-5 min-w-[180px] select-none">
      {/* Category */}
      <div>
        <h3 className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400 mb-2">
          Category
        </h3>
        <div className="flex flex-col gap-1.5">
          {categoryList.map((category) => (
            <button
              key={category.slug}
              type="button"
              onClick={() => selectCategory(category.slug)}
              className="flex items-center gap-2 cursor-pointer group text-left"
              aria-pressed={selectedCategory === category.slug}
            >
              <span
                className={cn(
                  "w-3.5 h-3.5 border rounded-[3px] flex items-center justify-center transition-all shrink-0",
                  selectedCategory === category.slug
                    ? "bg-neutral-900 border-neutral-900"
                    : "border-neutral-300 group-hover:border-neutral-900"
                )}
              >
                {selectedCategory === category.slug && (
                  <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 12 12">
                    <path d="M2.5 6l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span
                className={cn(
                  "text-[11px] capitalize transition-colors",
                  selectedCategory === category.slug ? "text-neutral-900 font-semibold" : "text-neutral-500 group-hover:text-neutral-900"
                )}
              >
                {category.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400 mb-2">
          Size
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {SIZES.map((size) => (
            <button
              key={size}
              onClick={() => setSelectedSizes(toggle(selectedSizes, size))}
              className={cn(
                "w-7 h-7 text-[9px] font-bold border rounded-[3px] transition-all cursor-pointer flex items-center justify-center",
                selectedSizes.includes(size)
                  ? "bg-neutral-900 text-white border-neutral-900"
                  : "border-neutral-200 text-neutral-500 hover:border-neutral-900 hover:text-neutral-900"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400 mb-2">
          Price
        </h3>
        <div className="flex flex-col gap-1">
          {PRICE_RANGES.map((range, i) => (
            <button
              key={range.label}
              onClick={() => setSelectedPriceRange(selectedPriceRange === i ? null : i)}
              className={cn(
                "text-left text-[10px] uppercase tracking-wider py-1 px-1.5 -ml-1.5 rounded transition-all flex items-center justify-between cursor-pointer",
                selectedPriceRange === i
                  ? "bg-neutral-100 text-neutral-900 font-bold"
                  : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50"
              )}
            >
              <span>{range.label}</span>
              {selectedPriceRange === i && (
                <div className="w-1.5 h-1.5 rounded-full bg-neutral-900" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-1">
        <h3 className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400 mb-2">
          Availability
        </h3>
        <button
          type="button"
          onClick={() => setInStockOnly(!inStockOnly)}
          className="flex min-h-8 w-full items-center gap-2 text-left cursor-pointer group"
          aria-pressed={inStockOnly}
        >
          <span
            className={cn(
              "w-3.5 h-3.5 border rounded-[3px] flex items-center justify-center transition-all shrink-0",
              inStockOnly
                ? "bg-neutral-900 border-neutral-900"
                : "border-neutral-300 group-hover:border-neutral-900"
            )}
          >
            {inStockOnly && (
              <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 12 12">
                <path d="M2.5 6l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
          <span
            className={cn(
              "text-[11px] transition-colors",
              inStockOnly ? "text-neutral-900 font-semibold" : "text-neutral-500 group-hover:text-neutral-900"
            )}
          >
            In Stock Only
          </span>
        </button>
      </div>

      {activeFilterCount > 0 && (
        <div className="mt-4 border-t border-neutral-200 pt-5">
          <button
            type="button"
            onClick={clearAll}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex flex-col">
      {/* Top bar (Sticky floating rounded control bar) */}
      <div className="sticky top-[60px] md:top-[72px] bg-white/95 backdrop-blur z-20 border border-neutral-200/80 rounded-[12px] md:rounded-[16px] px-6 my-4 shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
        <div className="relative flex items-center justify-between px-0 py-1 md:py-4">
          
          {/* Left Side: Filter trigger & Items count placed side-by-side */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFilterOpen(!filterOpen)}
              aria-expanded={filterOpen}
              aria-label={`Filter products${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ""}`}
              className="relative flex min-h-11 shrink-0 items-center gap-2 rounded-sm px-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-800 transition-colors hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 md:text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 stroke-[2]" />
              Filter
              {activeFilterCount > 0 && (
                <span className="text-[10px] font-mono font-medium text-amber-500">
                  ({activeFilterCount})
                </span>
              )}
            </button>
            <div className="h-3 w-px bg-neutral-200 mx-1" />
            <span className="text-[10px] font-mono tracking-widest text-neutral-400 select-none">
              {filtered.length} items
            </span>
            {pageCount > 1 && (
              <nav aria-label="Catalogue pages" className="hidden md:flex items-center gap-1 ml-2 border border-neutral-200 rounded-full px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => goToPage(activePage - 1)}
                  disabled={activePage === 1}
                  aria-label="Previous catalogue page"
                  className="min-w-7 min-h-7 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <ChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => goToPage(page)}
                    aria-label={`Go to catalogue page ${page}`}
                    aria-current={activePage === page ? "page" : undefined}
                    className={cn(
                      "min-w-7 min-h-7 rounded-full flex items-center justify-center text-[10px] font-mono transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
                      activePage === page
                        ? "bg-neutral-900 text-white font-bold"
                        : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100",
                    )}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => goToPage(activePage + 1)}
                  disabled={activePage === pageCount}
                  aria-label="Next catalogue page"
                  className="min-w-7 min-h-7 rounded-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <ChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </nav>
            )}
          </div>

          {/* Center: current catalogue context */}
          <span className="absolute left-1/2 hidden max-w-[34%] -translate-x-1/2 truncate text-center text-[10px] font-black uppercase tracking-[0.22em] text-neutral-500 select-none pointer-events-none lg:block lg:text-xs">
            {navigationLabel}
          </span>

          {/* Right Side: Sort dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              type="button"
              onClick={() => setSortOpen(!sortOpen)}
              aria-expanded={sortOpen}
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm px-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-800 transition-colors hover:text-neutral-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 md:text-xs"
            >
              {SORT_LABELS[sort]} <ChevronDown className={cn("w-3.5 h-3.5 transition-transform stroke-[2]", sortOpen && "rotate-180")} />
            </button>
            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  className="absolute right-0 top-full mt-3 bg-white border border-neutral-200 shadow-[0_8px_32px_rgba(0,0,0,0.06)] py-1.5 min-w-[180px] z-30 rounded-[8px]"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                >
                  {(Object.entries(SORT_LABELS) as [ShopSort, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => selectSort(key)}
                      className={cn(
                        "w-full text-left px-4 py-2.5 text-xs uppercase tracking-wider hover:bg-neutral-50 transition-colors font-medium text-neutral-600 hover:text-neutral-900",
                        sort === key && "font-black text-neutral-900"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-8 mt-8">
        {/* Desktop sidebar filter */}
        <AnimatePresence>
          {filterOpen && (
            <motion.aside
              className="hidden lg:block w-56 shrink-0 sticky top-[140px] h-[calc(100vh-160px)] overflow-y-auto no-scrollbar pb-6"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 224 }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
            >
              <FilterPanel />
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Product grid */}
        <div className="flex-1 min-w-0 transition-all duration-300">
          {filtered.length === 0 ? (
            <div className="py-24 text-center">
              <h3 className="text-xl font-bold uppercase tracking-widest mb-3">No Products Found</h3>
              <p className="text-neutral-500 mb-6 text-sm">Try adjusting your filters.</p>
              <button
                onClick={clearAll}
                className="border border-neutral-900 px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-neutral-900 hover:text-white transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div ref={productGridRef} className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 transition-all duration-300 scroll-mt-36">
              {visibleProducts.map((product, index) => {
                const page = Math.floor(index / PAGINATION_PAGE_SIZE) + 1;
                const isPageAnchor = index % PAGINATION_PAGE_SIZE === 0;
                return (
                <div
                  key={product.id}
                  id={`product-${product.id}`}
                  data-catalogue-page={page}
                  ref={isPageAnchor ? (node) => {
                    if (node) pageAnchorRefs.current.set(page, node);
                    else pageAnchorRefs.current.delete(page);
                  } : undefined}
                >
                  <ProductCard
                    product={product}
                    onQuickView={() => setQuickViewProduct(product)}
                  />
                </div>
              );})}
            </div>
          )}

          {filtered.length > visibleCount && (
            <div className="mt-12 flex flex-col items-center gap-3">
              <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-400" aria-live="polite">
                Showing {visibleProducts.length} of {filtered.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((count) => Math.min(count + LOAD_INCREMENT, filtered.length))}
                className="min-h-11 border border-neutral-900 bg-white px-8 py-3 text-[11px] font-bold uppercase tracking-widest text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Load More
              </button>
            </div>
          )}
        </div>

        {/* Desktop sidebar QuickView (Grid Squeezer) */}
        <AnimatePresence>
          {quickViewProduct && (
            <motion.aside
              className="hidden lg:block shrink-0 sticky top-[140px] h-[calc(100vh-160px)] overflow-y-auto no-scrollbar"
              initial={{ opacity: 0, width: 0, marginLeft: 0 }}
              animate={{ opacity: 1, width: 380, marginLeft: 32 }} // 380px wide + gap
              exit={{ opacity: 0, width: 0, marginLeft: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="w-[380px] h-full border border-neutral-200 rounded-[12px] overflow-hidden bg-white shadow-sm">
                <QuickViewDrawer
                  product={quickViewProduct}
                  isOpen={true}
                  onClose={() => setQuickViewProduct(null)}
                  desktopOnly
                />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile QuickView drawer (rendered globally since it's a portal on mobile) */}
      <QuickViewDrawer
        product={quickViewProduct || products[0]}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        mobileOnly
      />

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {filterOpen && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFilterOpen(false)}
            />
            <motion.div
              ref={mobileFilterRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-filter-title"
              className="fixed bottom-0 left-0 right-0 flex h-[85dvh] max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl border-t border-neutral-200/50 bg-white/95 backdrop-blur-2xl saturate-[1.8] z-50 lg:hidden outline-none"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", ease: [0.16, 1, 0.3, 1] as [number, number, number, number], duration: 0.4 }}
            >
              <div className="flex shrink-0 justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-neutral-200" />
              </div>
              <div className="flex min-h-0 flex-1 flex-col px-6">
                <div className="mb-6 flex shrink-0 items-center justify-between border-b border-neutral-100 py-4">
                  <span id="mobile-filter-title" className="font-bold uppercase tracking-widest text-sm">Filters</span>
                  <button
                    onClick={() => setFilterOpen(false)}
                    className="p-1 text-neutral-400 hover:text-neutral-900 transition-colors"
                    aria-label="Close filters"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div
                  role="group"
                  aria-label="Filter options"
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-5"
                >
                  <FilterPanel />
                </div>
                <div className="shrink-0 border-t border-neutral-100 bg-white/95 pt-3 pb-6">
                  <button
                    className="min-h-[52px] w-full bg-neutral-900 px-4 py-4 text-sm font-bold uppercase tracking-widest text-white transition-colors hover:bg-neutral-700"
                    onClick={() => setFilterOpen(false)}
                  >
                    Show {filtered.length} Result{filtered.length !== 1 ? "s" : ""}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
