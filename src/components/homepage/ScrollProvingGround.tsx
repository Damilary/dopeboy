"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { Product } from "@/types/commerce";
import { HOMEPAGE_MERCHANDISING } from "@/data/homepage-merchandising";
import ProductCard from "@/components/product/ProductCard";
import { cn } from "@/lib/utils";

interface ScrollProvingGroundProps {
  initialProducts: Product[];
}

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

export default function ScrollProvingGround({ initialProducts }: ScrollProvingGroundProps) {
  const config = HOMEPAGE_MERCHANDISING;
  const [activeModeValue, setActiveModeValue] = useState<string>(config.defaultMode);

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);

  const [isDwellActive, setIsDwellActive] = useState<boolean>(false);
  const [stolenCount, setStolenCount] = useState<number>(0);

  const stolenCountRef = useRef<number>(0);
  const isUnlockedRef = useRef<boolean>(false);
  const lastStrokeTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);

  const activeMode = config.modes.find((m) => m.value === activeModeValue) || config.modes[0];

  // Next category tab determination for pulse animation during bottom dwell
  const currentModeIndex = config.modes.findIndex((m) => m.value === activeModeValue);
  const nextMode = config.modes[(currentModeIndex + 1) % config.modes.length];

  // Dynamic live item counts per tab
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

  // Filtered active product set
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

  // 2-Scroll Latch & Dwell Physics (Wheel + Touch Interceptor)
  useEffect(() => {
    const checkDwell = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const windowH = window.innerHeight || 800;

      // Active when the bottom row and CTA button are comfortably framed in the viewport
      const isAtBottom = rect.bottom <= windowH + 40 && rect.bottom >= windowH - 120;
      setIsDwellActive(isAtBottom);

      // If scrolled significantly above the bottom zone, reset latch for next encounter
      if (rect.bottom > windowH + 180) {
        stolenCountRef.current = 0;
        isUnlockedRef.current = false;
        setStolenCount(0);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (!sectionRef.current) return;
      if (Math.abs(e.deltaY) < 2) return;

      const rect = sectionRef.current.getBoundingClientRect();
      const windowH = window.innerHeight || 800;

      if (e.deltaY > 0) {
        // Scrolling DOWN
        const isApproachingOrAtBottom =
          rect.top < 0 && rect.bottom <= windowH + 60 && rect.bottom >= windowH - 140;

        if (isApproachingOrAtBottom && !isUnlockedRef.current) {
          if (stolenCountRef.current < 2) {
            // Latch active: intercept event to hold viewport in Section 03 smoothly
            e.preventDefault();

            const now = Date.now();
            if (now - lastStrokeTimeRef.current > 350) {
              lastStrokeTimeRef.current = now;
              stolenCountRef.current += 1;
              setStolenCount(stolenCountRef.current);
              setIsDwellActive(true);
            }
          } else {
            // 2 scrolls have been consumed; on stroke 3 unlock smoothly
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > 350) {
              isUnlockedRef.current = true;
              // Allow stroke 3 to pass through natively to Section 04
            } else {
              // Still inside stroke 2 decay
              e.preventDefault();
            }
          }
        }
      } else if (e.deltaY < 0) {
        // Scrolling UP: Immediate zero-resistance escape
        if (rect.bottom > windowH + 180) {
          stolenCountRef.current = 0;
          isUnlockedRef.current = false;
          setStolenCount(0);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null || !sectionRef.current) return;
      const currentY = e.touches[0].clientY;
      const deltaY = touchStartYRef.current - currentY; // positive = swipe up = scroll down

      if (deltaY < -10) {
        // Swiping down (scrolling up): immediate release
        const rect = sectionRef.current.getBoundingClientRect();
        const windowH = window.innerHeight || 800;
        if (rect.bottom > windowH + 180) {
          stolenCountRef.current = 0;
          isUnlockedRef.current = false;
          setStolenCount(0);
        }
        return;
      }

      if (deltaY > 15) {
        const rect = sectionRef.current.getBoundingClientRect();
        const windowH = window.innerHeight || 800;
        const isApproachingOrAtBottom =
          rect.top < 0 && rect.bottom <= windowH + 60 && rect.bottom >= windowH - 140;

        if (isApproachingOrAtBottom && !isUnlockedRef.current) {
          if (stolenCountRef.current < 2) {
            if (e.cancelable) e.preventDefault();
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > 400) {
              lastStrokeTimeRef.current = now;
              stolenCountRef.current += 1;
              setStolenCount(stolenCountRef.current);
              setIsDwellActive(true);
              touchStartYRef.current = currentY;
            }
          } else {
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > 400) {
              isUnlockedRef.current = true;
            } else {
              if (e.cancelable) e.preventDefault();
            }
          }
        }
      }
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
    };

    window.addEventListener("scroll", checkDwell, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    checkDwell();

    return () => {
      window.removeEventListener("scroll", checkDwell);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  // Tab click handler: resets scroll smoothly to the docked navigation bar without jumping back to the hero
  const handleTabClick = (modeValue: string) => {
    setActiveModeValue(modeValue);
    stolenCountRef.current = 0;
    isUnlockedRef.current = false;
    setStolenCount(0);
    setIsDwellActive(false);

    if (headingRef.current) {
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      const stickyOffset = isMobile ? 84 : 52; // LabNavigation height (mobile stacked vs desktop)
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
      {/* ── Section 03 Canonical Presentation: Tight Refined Spacing (ZERO Void) ── */}
      <div 
        data-testid="scroll-latch-content"
        className="w-full pt-20 sm:pt-20 md:pt-24 pb-12 sm:pb-14 md:pb-16"
      >
        <div className="container mx-auto w-full max-w-[1440px] px-4 md:px-8 flex flex-col gap-8 sm:gap-10">
              
              <div className="flex flex-col">
                {/* Tight Editorial Heading: Eyebrow + Serif Headline (Directly bound to subtitle, eliminating empty gap) */}
                <div ref={headingRef} className="pb-0">
                  {config.eyebrow && (
                    <p className="text-[10px] md:text-xs font-bold tracking-[0.2em] uppercase text-neutral-400 mb-0.5">
                      {config.eyebrow}
                    </p>
                  )}
                  <h2 id="merchandising-title" className="text-3xl sm:text-4xl md:text-5xl font-serif font-normal tracking-tight uppercase leading-none text-neutral-950">
                    {config.title}
                  </h2>
                </div>

                {/* Sticky Horizon Bar: Subtitle on Left + Category Tabs on Right (Snug headline distance; comfortable docked top padding) */}
                <div 
                  ref={stickyBarRef}
                  className="sticky top-[84px] md:top-[52px] z-30 bg-white pt-4 pb-3 sm:pt-5 sm:pb-3.5 border-b border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 transition-all"
                >
                  {/* Left: Considered Selection Subtitle */}
                  <p className="text-xs sm:text-sm text-neutral-500 font-normal leading-snug">
                    {config.description || "A considered selection from the latest Dopeboy catalogue."}
                  </p>

                  {/* Right: Category Tabs with count badges, active underline, and next-tab pulse trigger */}
                  <div 
                    role="tablist" 
                    aria-label="Merchandising Categories"
                    className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar scrollbar-hide touch-pan-x shrink-0"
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
                          onClick={() => handleTabClick(mode.value)}
                          className={cn(
                            "relative text-[11px] md:text-xs font-bold uppercase tracking-[0.15em] whitespace-nowrap py-1.5 sm:py-2 transition-colors outline-none cursor-pointer flex items-center gap-2",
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
                              layoutId="horizonTabUnderline"
                              className="absolute bottom-0 left-0 right-0 h-[2px] bg-neutral-900 z-0"
                              transition={{ type: "spring", stiffness: 450, damping: 35 }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Natural Flowing Grid (NO internal scroll, NO frame boundaries, NO hanging!) */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeModeValue}
                    variants={FADE_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="min-h-[360px]"
                  >
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-5 lg:gap-x-6 gap-y-8 sm:gap-y-10 md:gap-y-12 pt-6">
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
