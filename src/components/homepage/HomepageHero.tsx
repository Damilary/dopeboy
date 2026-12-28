"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { HomepageHero as HomepageHeroData } from "@/data/homepage-hero";

interface HomepageHeroProps {
  campaigns: readonly HomepageHeroData[];
  initialIndex?: number;
}

const SLIDE_INTERVAL_MS = 8500;
const MOTION_EASE = [0.16, 1, 0.3, 1] as const;

export default function HomepageHero({ campaigns, initialIndex = 0 }: HomepageHeroProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const timerRef = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const data = campaigns[currentIndex] ?? campaigns[0];
  const canSlide = campaigns.length > 1;

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex((index + campaigns.length) % campaigns.length);
  }, [campaigns.length]);

  const handleNext = useCallback(() => {
    goToSlide(currentIndex + 1);
  }, [currentIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide]);

  // Mobile touch swipe gestures for native left/right carousel control
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    // Horizontal swipe threshold: > 45px delta and dominant horizontal vector
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX > 0) {
        handlePrev();
      } else {
        handleNext();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  // Keyboard accessibility: Left/Right arrows navigate, Space/K pauses/plays
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === " " || e.key === "k" || e.key === "K") {
      e.preventDefault();
      setIsPaused((p) => !p);
    }
  };

  useEffect(() => {
    if (!canSlide || isPaused || isHovered || prefersReducedMotion) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(handleNext, SLIDE_INTERVAL_MS);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [canSlide, isPaused, isHovered, prefersReducedMotion, handleNext]);

  if (!data) return null;

  return (
    <section
      aria-label="Campaign Hero"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-[100dvh] min-h-[580px] overflow-hidden bg-neutral-950 outline-none focus-visible:ring-1 focus-visible:ring-white/30"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
    >
      {/* ── Background Media Layer (Cross-Fade with Brand Anti-Download Protection) ── */}
      {campaigns.map((campaign, index) => campaign.media.type === "image" && (
        <div
          key={campaign.media.desktop}
          aria-hidden={index !== currentIndex}
          onContextMenu={(e) => e.preventDefault()}
          className={`absolute inset-0 select-none transition-opacity duration-700 ease-in-out ${
            prefersReducedMotion ? "duration-0" : ""
          } ${index === currentIndex ? "opacity-100 z-0" : "pointer-events-none opacity-0"}`}
        >
          {/* Desktop Image with Speculative Pre-Warming */}
          <div className="absolute inset-0 hidden md:block select-none" onContextMenu={(e) => e.preventDefault()}>
            <Image
              src={campaign.media.desktop}
              alt={index === currentIndex ? campaign.media.alt : ""}
              fill
              priority={index === currentIndex || index === (currentIndex + 1) % campaigns.length}
              draggable={false}
              className="object-cover pointer-events-none select-none"
              style={{ objectPosition: campaign.media.desktopPosition ?? "right center" }}
              sizes="100vw"
            />
          </div>
          {/* Mobile Image with Speculative Pre-Warming */}
          <div className="absolute inset-0 md:hidden select-none" onContextMenu={(e) => e.preventDefault()}>
            <Image
              src={campaign.media.mobile}
              alt={index === currentIndex ? campaign.media.alt : ""}
              fill
              priority={index === currentIndex || index === (currentIndex + 1) % campaigns.length}
              draggable={false}
              className="object-cover pointer-events-none select-none"
              style={{ objectPosition: campaign.media.mobilePosition ?? "right center" }}
              sizes="100vw"
            />
          </div>
        </div>
      ))}

      {/* ── Editorial Tonal Overlays (Preserving Photo Depth & Legibility) ── */}
      <div 
        className="absolute inset-0 pointer-events-none" 
        style={{ backgroundColor: "rgba(0,0,0,0.24)" }}
        aria-hidden="true" 
      />
      <div 
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10 pointer-events-none" 
        aria-hidden="true"
      />

      {/* ── Content Layer (Expression OS Type B Delayed Entrance) ── */}
      <div className="absolute inset-0 flex flex-col justify-end z-10 pointer-events-none">
        <div className="container mx-auto px-5 sm:px-8 md:px-16 lg:px-24 pb-24 sm:pb-28 md:pb-32 lg:pb-36">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.75, ease: MOTION_EASE }}
              className="flex w-full max-w-[620px] flex-col items-start text-white pointer-events-auto"
            >
              {/* Campaign Label (Montserrat Tracked High-Fashion Kicker) */}
              <p className="mb-2 sm:mb-3 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.25em] text-white/80 drop-shadow-sm">
                {data.campaignLabel}
              </p>

              {/* Headline (Cormorant Garamond Display Serif with fluid clamping) */}
              <h1 className="mb-4 sm:mb-5 font-serif text-[34px] xs:text-[40px] sm:text-[54px] md:text-[68px] lg:text-[80px] font-normal leading-[1.02] sm:leading-[0.98] tracking-[-0.02em] text-white drop-shadow-md break-words">
                {data.title}
              </h1>

              {/* Supporting Copy */}
              <p className="mb-6 sm:mb-8 max-w-[460px] text-xs sm:text-base md:text-[17px] font-light leading-relaxed text-white/85 drop-shadow-sm">
                {data.description}
              </p>

              {/* Action CTAs */}
              <div className="mt-1 sm:mt-2 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                {/* Primary CTA */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                  className="w-full sm:w-auto"
                >
                  <Link
                    href={data.primaryCTA.href}
                    className="flex items-center justify-center min-h-[48px] sm:min-h-[50px] px-8 sm:px-9 bg-white text-neutral-950 text-[11px] sm:text-[12px] font-bold tracking-[0.18em] uppercase rounded-full hover:bg-neutral-100 active:bg-neutral-200 transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-4 cursor-pointer w-full text-center"
                  >
                    {data.primaryCTA.label}
                  </Link>
                </motion.div>

                {/* Secondary CTA */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                  className="w-full sm:w-auto"
                >
                  <Link
                    href={data.secondaryCTA.href}
                    className="flex items-center justify-center min-h-[48px] sm:min-h-[50px] px-7 sm:px-8 bg-transparent text-white border border-white/35 text-[11px] sm:text-[12px] font-bold tracking-[0.18em] uppercase rounded-full hover:bg-white/10 hover:border-white active:bg-white/15 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-4 cursor-pointer w-full text-center"
                  >
                    {data.secondaryCTA.label}
                  </Link>
                </motion.div>
              </div>

              {/* Campaign Metadata Details */}
              {data.metadata && data.metadata.length > 0 && (
                <div className="mt-8 flex flex-wrap gap-4 text-[10px] font-medium uppercase tracking-[0.14em] text-white/50">
                  {data.metadata.map((item, index) => (
                    <span key={index} className="flex items-center gap-4">
                      {item}
                      {index < data.metadata!.length - 1 && (
                        <span className="w-1 h-1 bg-white/25 rounded-full" />
                      )}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Controlled Sequence Architectural Navigation (Thumb Zone Envelopes) ── */}
      {canSlide && (
        <div className="absolute bottom-5 right-4 sm:bottom-6 sm:right-6 md:bottom-10 md:right-10 z-20 flex items-center gap-1 sm:gap-1.5 rounded-full border border-white/20 bg-black/45 px-2 py-1.5 text-white backdrop-blur-md shadow-lg">
          <button
            type="button"
            onClick={handlePrev}
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-all hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            aria-label="Previous hero campaign"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          
          <div className="relative flex flex-col items-center justify-center">
            <p className="min-w-[52px] sm:min-w-[56px] text-center text-[10px] font-mono font-semibold tracking-[0.16em] sm:tracking-[0.18em] text-white/90" aria-live="polite">
              {String(currentIndex + 1).padStart(2, "0")} / {String(campaigns.length).padStart(2, "0")}
            </p>
            {/* Architectural 1px dwell timeline indicator (0% to 100% over 8500ms) */}
            {!isPaused && !isHovered && !prefersReducedMotion && (
              <div className="w-8 sm:w-9 h-[1.5px] bg-white/20 mt-0.5 rounded-full overflow-hidden">
                <motion.div
                  key={`hero-dwell-${currentIndex}`}
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: SLIDE_INTERVAL_MS / 1000, ease: "linear" }}
                  className="h-full bg-white rounded-full"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-all hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            aria-label="Next hero campaign"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>

          <div className="h-3.5 w-px bg-white/20 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setIsPaused((paused) => !paused)}
            className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-all hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            aria-label={isPaused ? "Play hero campaign rotation" : "Pause hero campaign rotation"}
            aria-pressed={isPaused}
          >
            {isPaused ? (
              <Play aria-hidden="true" className="h-3.5 w-3.5 translate-x-[1px]" fill="currentColor" />
            ) : (
              <Pause aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}
