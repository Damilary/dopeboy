"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export interface UseScrollLatchOptions {
  enabled?: boolean;
  maxStolenStrokes?: number;
  strokeDebounceMs?: number;
  touchDebounceMs?: number;
}

export interface UseScrollLatchReturn {
  sectionRef: React.RefObject<HTMLElement | null>;
  isDwellActive: boolean;
  stolenCount: number;
  resetLatch: () => void;
}

/**
 * Production-grade custom hook encapsulating the 2-scroll downward latch physics,
 * bottom dwell zone detection, and touch gesture clustering.
 *
 * Adheres strictly to Law 7 of the Storefront Lab Proving Ground standard:
 * - 100% mechanical invariance with approved proving ground physics.
 * - Pure event cancellation via `e.preventDefault()`, zero programmatic scroll fighting.
 * - Unconditional upward scroll escape (`deltaY < 0`).
 * - Complete unmount cleanup eliminating memory leaks during client-side Next.js route transitions.
 */
export function useScrollLatch({
  enabled = true,
  maxStolenStrokes = 2,
  strokeDebounceMs = 350,
  touchDebounceMs = 400,
}: UseScrollLatchOptions = {}): UseScrollLatchReturn {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isDwellActive, setIsDwellActive] = useState<boolean>(false);
  const [stolenCount, setStolenCount] = useState<number>(0);

  const stolenCountRef = useRef<number>(0);
  const isUnlockedRef = useRef<boolean>(false);
  const lastStrokeTimeRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);

  const resetLatch = useCallback(() => {
    stolenCountRef.current = 0;
    isUnlockedRef.current = false;
    setStolenCount(0);
    setIsDwellActive(false);
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const checkDwell = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const windowH = window.innerHeight || 800;

      // Active when the bottom row and action CTA are comfortably framed in the viewport
      const isAtBottom = rect.bottom <= windowH + 40 && rect.bottom >= windowH - 120;
      setIsDwellActive(isAtBottom);

      // If scrolled significantly above the bottom dwell zone, reset latch for next encounter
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
        // Scrolling DOWN: check if approaching or resting at bottom of the section
        const isApproachingOrAtBottom =
          rect.top < 0 && rect.bottom <= windowH + 60 && rect.bottom >= windowH - 140;

        if (isApproachingOrAtBottom && !isUnlockedRef.current) {
          if (stolenCountRef.current < maxStolenStrokes) {
            // Latch active: intercept downward stroke smoothly via pure event cancellation
            e.preventDefault();

            const now = Date.now();
            if (now - lastStrokeTimeRef.current > strokeDebounceMs) {
              lastStrokeTimeRef.current = now;
              stolenCountRef.current += 1;
              setStolenCount(stolenCountRef.current);
              setIsDwellActive(true);
            }
          } else {
            // maxStolenStrokes have been consumed; on subsequent stroke, unlock passage to next section
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > strokeDebounceMs) {
              isUnlockedRef.current = true;
              // Allow stroke to pass through natively to Section 04
            } else {
              // Still inside stroke decay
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
          if (stolenCountRef.current < maxStolenStrokes) {
            if (e.cancelable) e.preventDefault();
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > touchDebounceMs) {
              lastStrokeTimeRef.current = now;
              stolenCountRef.current += 1;
              setStolenCount(stolenCountRef.current);
              setIsDwellActive(true);
              touchStartYRef.current = currentY;
            }
          } else {
            const now = Date.now();
            if (now - lastStrokeTimeRef.current > touchDebounceMs) {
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

    // Initial evaluation
    checkDwell();

    return () => {
      window.removeEventListener("scroll", checkDwell);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [enabled, maxStolenStrokes, strokeDebounceMs, touchDebounceMs]);

  return {
    sectionRef,
    isDwellActive,
    stolenCount,
    resetLatch,
  };
}
