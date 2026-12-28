"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { Product } from "@/types/commerce";
import { HOMEPAGE_MERCHANDISING } from "@/data/homepage-merchandising";
import ProductCard from "@/components/product/ProductCard";
import { useScrollLatch } from "@/hooks/useScrollLatch";
import { cn } from "@/lib/utils";

interface HomepageMerchandisingProps {
  initialProducts: Product[];
}

// Mode pill signature color tokens — matching owner-approved Concept 2 palette
const MODE_BADGE_THEMES: Record<string, { active: string; inactive: string }> = {
  featured: {
    active: "bg-neutral-950 text-white border-neutral-950 shadow-xs",
    inactive: "bg-[#FEF3C7] text-[#92400E] border-transparent",
  },
  "new-arrivals": {
    active: "bg-neutral-950 text-white border-neutral-950 shadow-xs",
    inactive: "bg-[#D1FAE5] text-[#065F46] border-transparent",
  },
  "best-sellers": {
    active: "bg-neutral-950 text-white border-neutral-950 shadow-xs",
    inactive: "bg-[#EDE9FE] text-[#5B21B6] border-transparent",
  },
};

const EASING = [0.16, 1, 0.3, 1] as [number, number, number, number];
const FADE_VARIANTS = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASING } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15, ease: EASING } },
};

export default function HomepageMerchandising({ initialProducts }: HomepageMerchandisingProps) {
  const config = HOMEPAGE_MERCHANDISING;
  const [activeModeValue, setActiveModeValue] = useState<string>(config.defaultMode);

  const headingRef = useRef<HTMLDivElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);

  // Production-grade 2-scroll downward latch, bottom dwell zone & touch gesture clustering
  const { sectionRef, isDwellActive, stolenCount, resetLatch } = useScrollLatch({ enabled: true });

  const activeMode = config.modes.find((m) => m.value === activeModeValue) || config.modes[0];

  // Next category tab determination for peripheral pulse animation during bottom dwell
  const currentModeIndex = config.modes.findIndex((m) => m.value === activeModeValue);
  const nextMode = config.modes[(currentModeIndex + 1) % config.modes.length];

  // Dynamic live item counts per tab (High-End Streetwear Inventory Signaling, max 12)
  const modeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    config.modes.forEach((mode) => {
      const q = mode.query;
      const count = initialProducts.filter((p) => {
        if (!p.publicName || !p.retailPrice || !p.slug || !p.images?.[0]?.url) return false;
        if (p.availability === "out_of_stock") return false;
        if (q.featured && !p.featured) return false;
        if (q.newArrival && !p.newArrival) return false;
        if (q.bestseller && !p.bestseller) return false;
        return true;
      }).length;
      counts[mode.value] = Math.min(count, 12);
    });
    return counts;
  }, [initialProducts, config.modes]);

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((p) => {
      const q = activeMode.query;
      if (q.featured && !p.featured) return false;
      if (q.newArrival && !p.newArrival) return false;
      if (q.bestseller && !p.bestseller) return false;

      if (!p.publicName || !p.retailPrice || !p.slug || !p.images?.[0]?.url) return false;
      if (p.availability === "out_of_stock") return false;

      return true;
    }).slice(0, 12);
  }, [initialProducts, activeMode]);

  // Tab click handler: resets scroll smoothly to docked sticky horizon bar below SiteHeader and clears latch
  const handleTabClick = (modeValue: string) => {
    setActiveModeValue(modeValue);
    resetLatch();

    if (headingRef.current) {
      // Responsive sticky offset: 60px mobile header vs 72px desktop header
      const stickyOffset = typeof window !== "undefined" && window.innerWidth < 768 ? 60 : 72;
      const headingRect = headingRef.current.getBoundingClientRect();
      const headingBottomDocY = window.pageYOffset + headingRect.bottom;
      const dockScrollY = headingBottomDocY - stickyOffset;

      if (window.pageYOffset > dockScrollY) {
        window.scrollTo({
          top: dockScrollY,
          behavior: "smooth",
        });
      }
    }
  };

  return (
    <section 
      ref={sectionRef}
      data-testid="scroll-latch-track"
      aria-labelledby="merchandising-title" 
      className="w-full bg-white border-b border-neutral-100 flex flex-col relative scroll-mt-[72px]"
      style={{ scrollSnapAlign: "none" }}
    >
      <div 
        data-testid="scroll-latch-content"
        className="w-full pt-20 sm:pt-20 md:pt-24 pb-12 sm:pb-14 md:pb-16"
      >
        <div className="container mx-auto w-full max-w-[1440px] px-4 md:px-8">
          <div className="flex flex-col">
            {/* Static Editorial Heading: Eyebrow + Cormorant Garamond Serif Display Title */}
            <div ref={headingRef} className="pb-0">
              {config.eyebrow && (
                <p className="text-[10px] md:text-xs font-bold tracking-[0.2em] uppercase text-neutral-400 mb-0.5">
                  {config.eyebrow}
                </p>
              )}
              <h2 
                id="merchandising-title" 
                className="text-3xl sm:text-4xl md:text-5xl font-serif font-normal tracking-tight uppercase leading-none text-neutral-950"
              >
                {config.title}
              </h2>
            </div>

            {/* ── Sticky Horizon Bar (Owner-Approved Concept 2 Architecture) ── */}
            <div 
              ref={stickyBarRef}
              className="sticky top-[60px] md:top-[72px] z-30 bg-white pt-3 pb-2.5 sm:pt-5 sm:pb-3.5 border-b border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4 transition-all"
            >
              {/* Left: Considered Selection Subtitle */}
              <p className="text-xs sm:text-sm text-neutral-500 font-normal leading-snug">
                {config.description || "A considered selection from the latest Dopeboy catalogue."}
              </p>

              {/* Right: Category Tabs with count badges and active underline (Mobile Edge Bleed) */}
              <div 
                role="tablist" 
                aria-label="Merchandising Categories"
                className="flex items-center gap-3 sm:gap-6 overflow-x-auto no-scrollbar scrollbar-hide touch-pan-x shrink-0 pr-4 md:pr-0 -mx-4 px-4 sm:mx-0 sm:px-0"
              >
                {config.modes.map((mode) => {
                  const isActive = activeModeValue === mode.value;
                  const isNextTab = mode.value === nextMode.value;
                  const isNextPulsing = isDwellActive && isNextTab && !isActive;
                  const count = modeCounts[mode.value] ?? 0;
                  const badgeTheme = MODE_BADGE_THEMES[mode.value] ?? MODE_BADGE_THEMES.featured;

                  return (
                    <button
                      key={mode.value}
                      role="tab"
                      aria-selected={isActive}
                      id={`tab-${mode.value}`}
                      aria-controls={`panel-${mode.value}`}
                      onClick={() => handleTabClick(mode.value)}
                      className={cn(
                        "relative text-[11px] md:text-xs font-bold uppercase tracking-[0.14em] whitespace-nowrap py-1.5 sm:py-2 transition-colors outline-none cursor-pointer flex items-center gap-2",
                        isActive ? "text-neutral-950" : isNextPulsing ? "text-neutral-900 font-extrabold" : "text-neutral-400 hover:text-neutral-700"
                      )}
                    >
                      <span className="relative z-10">{mode.label}</span>
                      {isNextPulsing ? (
                        <motion.span
                          data-testid={`pulse-badge-${mode.value}`}
                          animate={{
                            scale: stolenCount > 0 ? [1, 1.15, 1] : [1, 1.1, 1],
                            boxShadow: [
                              "0 0 0 0 rgba(16, 185, 129, 0)",
                              stolenCount > 0
                                ? "0 0 0 6px rgba(16, 185, 129, 0.35)"
                                : "0 0 0 4px rgba(16, 185, 129, 0.22)",
                              "0 0 0 0 rgba(16, 185, 129, 0)",
                            ],
                          }}
                          transition={{
                            duration: stolenCount > 0 ? 0.8 : 1.3,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="font-mono text-[11px] tabular-nums font-black px-2 py-0.5 rounded-full border transition-all duration-200 leading-none min-w-[26px] inline-flex items-center justify-center tracking-normal bg-emerald-50 text-emerald-800 border-emerald-400"
                        >
                          {count < 10 ? `0${count}` : count}
                        </motion.span>
                      ) : (
                        <span
                          className={cn(
                            "font-mono text-[11px] tabular-nums font-black px-2 py-0.5 rounded-full border transition-all duration-200 leading-none min-w-[26px] inline-flex items-center justify-center tracking-normal",
                            isActive ? badgeTheme.active : badgeTheme.inactive
                          )}
                        >
                          {count < 10 ? `0${count}` : count}
                        </span>
                      )}
                      {isActive && (
                        <motion.div
                          layoutId="merchandisingActiveTabUnderline"
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-neutral-950 z-0"
                          transition={{ type: "spring", stiffness: 450, damping: 35 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Natural Flowing Grid (Contained inside flex-col so Sticky Horizon Bar stays pinned above it!) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModeValue}
                id={`panel-${activeMode.value}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeMode.value}`}
                variants={FADE_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="min-h-[360px]"
              >
                {filteredProducts.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 sm:gap-x-5 lg:gap-x-6 gap-y-6 sm:gap-y-10 md:gap-y-12 pt-6">
                    {filteredProducts.map((product, index) => (
                      <div key={product.id} className="w-full">
                        <ProductCard 
                          product={product} 
                          metadataVariant="3a-pure" 
                          suppressDrawerOpen 
                          priority={index < 4}
                          className="w-full" 
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center bg-neutral-50 rounded-[4px]">
                    <h3 className="text-lg font-bold uppercase tracking-widest text-neutral-900 mb-2">
                      The selection is updating
                    </h3>
                    <p className="text-sm text-neutral-500 mb-6">
                      Explore the full shop for our complete catalog.
                    </p>
                    <Link
                      href={config.viewAll.href}
                      className="inline-block bg-neutral-900 text-white px-8 py-3.5 text-[11px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors"
                    >
                      Shop All
                    </Link>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Clean Centered Action Button with 2-Scroll Micro-Haptic Latch Response (ZERO ARROWS) */}
            {filteredProducts.length > 0 && (
              <div className="flex justify-center mt-11 sm:mt-14 md:mt-16">
                <motion.div
                  key={`cta-latch-nudge-${stolenCount}`}
                  animate={
                    stolenCount === 1
                      ? { y: [0, 4, 0], scale: [1, 1.02, 1] }
                      : stolenCount === 2
                      ? { y: [0, 6, 0], scale: [1, 1.03, 1] }
                      : { y: 0, scale: 1 }
                  }
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <Link
                    href={activeMode.viewAllHref}
                    className="inline-flex items-center justify-center min-h-[48px] px-10 bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-black uppercase tracking-[0.2em] transition-all hover:scale-[1.01] active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-950 focus-visible:outline-offset-4 cursor-pointer"
                  >
                    Shop All {activeMode.label}
                  </Link>
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Native Magnetic Bottom Snap Detent Sentinel (ZERO Top Freezing, 100% Bottom Snap) ── */}
      <div 
        data-testid="scroll-snap-sentinel"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-px snap-end snap-always"
        style={{ scrollSnapAlign: "end", scrollSnapStop: "always" }}
      />
    </section>
  );
}
