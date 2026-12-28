"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface CampaignSlide {
  campaign: string;
  title: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
  image: string;
  alt: string;
  theme: "dark" | "beige" | "light" | "olive";
}

const CAMPAIGN_SLIDES: CampaignSlide[] = [
  {
    campaign: "EVERYDAY EDIT",
    title: "NEW ARRIVALS",
    description: "Explore new catalogue pieces selected for everyday rotation.",
    buttonLabel: "Explore New In",
    buttonHref: "/collection/new-arrivals",
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&auto=format&fit=crop&q=80",
    alt: "Young model posing in streetwear clothes",
    theme: "dark",
  },
  {
    campaign: "NEW SEASON",
    title: "NEW LOOKS",
    description: "Discover fresh shapes, high-comfort outerwear, and signature denim.",
    buttonLabel: "Shop Now",
    buttonHref: "/collection/weekend-edit",
    image: "https://images.unsplash.com/photo-1603252109303-2751441dd157?w=800&auto=format&fit=crop&q=80",
    alt: "Model wearing camel trench coat",
    theme: "beige",
  },
  {
    campaign: "STREETWEAR EDIT",
    title: "UTILITY LAYERS",
    description: "A focused edit of outerwear, relaxed silhouettes, and daily layers.",
    buttonLabel: "View Streetwear",
    buttonHref: "/collection/streetwear",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80",
    alt: "Inside a minimalist luxury design store",
    theme: "light",
  },
  {
    campaign: "CORE COLLECTION",
    title: "ESSENTIAL PIECES",
    description: "Browse versatile catalogue staples designed to anchor a wardrobe.",
    buttonLabel: "View Essentials",
    buttonHref: "/collection/essentials",
    image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=80",
    alt: "Macro detail of luxury fabric weaves",
    theme: "olive",
  },
];

// Duplicate slides to allow infinite scrolling:
// [Card 3, Card 0, Card 1, Card 2, Card 3, Card 0]
const CAROUSEL_SLIDES: CampaignSlide[] = [
  CAMPAIGN_SLIDES[CAMPAIGN_SLIDES.length - 1], // Clone of Card 3 (index 0)
  ...CAMPAIGN_SLIDES,                          // Cards 0, 1, 2, 3 (indices 1, 2, 3, 4)
  CAMPAIGN_SLIDES[0],                          // Clone of Card 0 (index 5)
];

export default function CampaignSlider() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isProgrammaticScroll = useRef(false);
  const [activeIndex, setActiveIndex] = useState(1); // Start at real Card 0 (index 1)
  const [isDesktop, setIsDesktop] = useState(false);
  const [isInteractionPaused, setIsInteractionPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check if we are on desktop for step calculations
  useEffect(() => {
    const checkWidth = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    checkWidth();
    window.addEventListener("resize", checkWidth);
    return () => window.removeEventListener("resize", checkWidth);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  // Initialize scroll position to real Card 0 (index 1) on mount / resize
  const scrollToIndex = useCallback((index: number, animate = true) => {
    const track = scrollRef.current;
    const target = track?.children.item(index) as HTMLElement | null;
    if (!track || !target) return;

    if (animate) {
      isProgrammaticScroll.current = true;
    }

    track.scrollTo({
      left: target.offsetLeft - track.offsetLeft,
      behavior: animate && !prefersReducedMotion ? "smooth" : "auto",
    });
    setActiveIndex(index);

    if (animate) {
      // Release programmatic scroll lock after the smooth scroll animation completes (350ms duration)
      setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 400);
    }
  }, [prefersReducedMotion]);

  useEffect(() => {
    const initScroll = setTimeout(() => {
      scrollToIndex(1, false);
    }, 150);
    return () => clearTimeout(initScroll);
  }, [isDesktop, scrollToIndex]);

  const handleNext = useCallback(() => {
    const nextIndex = activeIndex + 1;
    scrollToIndex(nextIndex, true);

    // If reaching the end clone (index 5), snap back to real Card 0 (index 1) after transition completes
    if (nextIndex >= 5) {
      setTimeout(() => {
        scrollToIndex(1, false);
      }, 350);
    }
  }, [activeIndex, scrollToIndex]);

  const handlePrev = useCallback(() => {
    const prevIndex = activeIndex - 1;
    scrollToIndex(prevIndex, true);

    // If reaching the start clone (index 0), snap forward to real Card 3 (index 4) after transition completes
    if (prevIndex <= 0) {
      setTimeout(() => {
        scrollToIndex(4, false);
      }, 350);
    }
  }, [activeIndex, scrollToIndex]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    
    // Ignore all scroll events fired programmatically during active smooth scrolling transitions
    if (isProgrammaticScroll.current) return;

    const track = scrollRef.current;
    const children = Array.from(track.children) as HTMLElement[];
    const index = children.reduce((closestIndex, child, childIndex) => {
      const childLeft = child.offsetLeft - track.offsetLeft;
      const closestLeft = children[closestIndex].offsetLeft - track.offsetLeft;
      return Math.abs(childLeft - track.scrollLeft) < Math.abs(closestLeft - track.scrollLeft)
        ? childIndex
        : closestIndex;
    }, 0);
    
    // Sync index for manual swipe snaps
    if (index !== activeIndex && index >= 1 && index <= 4) {
      setActiveIndex(index);
    }
  };

  // Autoplay Loop (resets when activeIndex updates, pauses on hover/touch)
  useEffect(() => {
    if (isInteractionPaused || prefersReducedMotion) return;

    const interval = setInterval(() => {
      handleNext();
    }, 4000);

    return () => clearInterval(interval);
  }, [handleNext, isInteractionPaused, prefersReducedMotion]);

  // Compute active dot index mapping to the 4 real cards (0, 1, 2, 3)
  const activeDotIndex = (activeIndex - 1 + 4) % 4;

  return (
    <section 
      aria-label="Promotions and campaigns" 
      className="py-12 bg-white border-b border-neutral-100 overflow-hidden"
      onMouseEnter={() => setIsInteractionPaused(true)}
      onMouseLeave={() => setIsInteractionPaused(false)}
      onFocusCapture={() => setIsInteractionPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsInteractionPaused(false);
        }
      }}
      onTouchStart={() => setIsInteractionPaused(true)}
      onTouchEnd={() => setIsInteractionPaused(false)}
    >
      <div className="container mx-auto px-12 md:px-20 max-w-[1440px] relative flex flex-col gap-6">
        
        {/* Relative wrapper for track and edge-aligned floating arrows */}
        <div className="relative w-full">
          
          {/* Navigation Controls (Arrows placed outside the track) */}
          <div className="absolute inset-y-0 -left-10 md:-left-12 -right-10 md:-right-12 flex items-center justify-between pointer-events-none z-20">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePrev}
              className="w-10 h-10 rounded-full bg-white/60 hover:bg-white/80 active:bg-white text-neutral-800 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-white/80 backdrop-blur-md flex items-center justify-center cursor-pointer pointer-events-auto transition-colors"
              aria-label="Previous Page"
            >
              <ArrowLeft className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleNext}
              className="w-10 h-10 rounded-full bg-white/60 hover:bg-white/80 active:bg-white text-neutral-800 shadow-[0_4px_16px_rgba(0,0,0,0.05)] border border-white/80 backdrop-blur-md flex items-center justify-center cursor-pointer pointer-events-auto transition-colors"
              aria-label="Next Page"
            >
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
 
          {/* Scroll snapping track (Zero-CLS, smooth momentum drag) */}
          <div 
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-hide w-full py-2 px-1 z-10"
          >
            {CAROUSEL_SLIDES.map((slide, index) => (
              <div
                key={`${slide.title}-${index}`}
                className="w-[88vw] md:w-[calc(50%_-_10px)] shrink-0 snap-center md:snap-start"
              >
                {/* Card Container (Split flex item with elevated shadow and hover lift) */}
                <div className={cn(
                  "w-full flex flex-col sm:flex-row min-h-[320px] md:min-h-[360px] overflow-hidden rounded-[8px] border border-white/50 shadow-[0_16px_48px_rgba(0,0,0,0.04)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_24px_64px_rgba(0,0,0,0.08)]",
                  slide.theme === "dark" && "bg-neutral-950 text-white border-white/10",
                  slide.theme === "beige" && "bg-[#EAE6E1] text-neutral-800 border-white/10",
                  slide.theme === "light" && "bg-[#F5F5F5] text-neutral-800 border-neutral-200",
                  slide.theme === "olive" && "bg-[#2D302E] text-white border-white/10"
                )}>
                  
                  {/* Left side text */}
                  <div className="flex-1 p-6 md:p-8 flex flex-col justify-between items-start z-10">
                    <div className="flex flex-col items-start gap-2 md:gap-3">
                      <span className="text-[10px] font-black uppercase tracking-[0.25em] opacity-80 leading-none">
                        {slide.campaign}
                      </span>
                      <h3 className="text-2xl md:text-3xl font-serif font-bold tracking-tight leading-tight">
                        {slide.title}
                      </h3>
                      <p className="text-[11px] md:text-xs max-w-[280px] opacity-75 font-normal leading-relaxed">
                        {slide.description}
                      </p>
                    </div>
                    
                    {/* Small rounded action button */}
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.2 }}
                      className="mt-4"
                    >
                      <Link
                        href={slide.buttonHref}
                        className={cn(
                          "inline-flex items-center justify-center min-h-[44px] sm:min-h-[38px] px-6 text-[10px] font-bold uppercase tracking-widest rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer active:scale-95",
                          (slide.theme === "dark" || slide.theme === "olive")
                            ? "bg-white text-neutral-950 hover:bg-neutral-100 focus-visible:outline-white"
                            : "bg-neutral-900 text-white hover:bg-neutral-800 focus-visible:outline-neutral-900"
                        )}
                      >
                        {slide.buttonLabel}
                      </Link>
                    </motion.div>
                  </div>

                  {/* Right side image */}
                  <div className="relative w-full h-[200px] sm:h-auto sm:w-[58%] shrink-0 overflow-hidden bg-neutral-200/40 select-none" onContextMenu={(e) => e.preventDefault()}>
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      fill
                      sizes="(max-width: 768px) 88vw, 25vw"
                      draggable={false}
                      className="object-cover object-center transition-transform duration-700 hover:scale-105 pointer-events-none select-none"
                      loading="lazy"
                    />
                  </div>

                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pagination Dots (Always map to the 4 real cards with 40px touch envelopes) */}
        <div className="flex items-center justify-center gap-1 sm:gap-2 mt-2 z-20 relative">
          {CAMPAIGN_SLIDES.map((_, index) => {
            const isActive = index === activeDotIndex;
            return (
              <button
                key={index}
                onClick={() => scrollToIndex(index + 1)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center focus:outline-none cursor-pointer active:scale-90 transition-transform"
                aria-label={`Go to slide ${index + 1}`}
              >
                <div 
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    isActive ? "w-6 bg-neutral-800" : "w-2 bg-neutral-300 hover:bg-neutral-400"
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
