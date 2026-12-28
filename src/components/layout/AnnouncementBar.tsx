"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Announcement } from "@/data/site-announcements";

interface AnnouncementBarProps {
  announcements: Announcement[];
  /** Controlled by TopShell — slides bar up off-screen when true */
  hidden?: boolean;
}

export default function AnnouncementBar({ announcements, hidden = false }: AnnouncementBarProps) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  const count = announcements.length;

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const stopRotation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startRotation = useCallback(() => {
    if (count <= 1 || paused || prefersReduced) return;
    stopRotation();
    intervalRef.current = setInterval(() => {
      setCurrent((c) => (c + 1) % count);
    }, 7000);
  }, [count, paused, prefersReduced, stopRotation]);

  useEffect(() => {
    startRotation();
    return stopRotation;
  }, [startRotation, stopRotation]);

  const goTo = (index: number) => {
    stopRotation();
    setPaused(true);
    setCurrent(index);
  };

  const prev = () => goTo((current - 1 + count) % count);
  const next = () => goTo((current + 1) % count);

  // Pause on focus inside region
  const handleFocus = () => {
    stopRotation();
    setPaused(true);
  };

  if (count === 0) return null;

  const item = announcements[current];

  return (
    <div
      ref={regionRef}
      role="region"
      aria-label="Site announcements"
      aria-hidden={hidden}
      onMouseEnter={() => { stopRotation(); }}
      onMouseLeave={() => { if (!paused) startRotation(); }}
      onFocus={handleFocus}
      className="fixed left-0 right-0 top-0 z-[45] bg-neutral-900 text-white overflow-hidden"
      style={{
        height: "var(--announcement-height, 44px)",
        transform: hidden ? "translateY(-100%)" : "translateY(0)",
        transition: prefersReduced
          ? "none"
          : "transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {/* Inner — vertically centred with comfortable padding */}
      <div className="relative flex h-full items-center justify-center px-12 sm:px-10 md:px-14">
        {/* Previous button (WCAG 2.2 AAA / Apple HIG 48px Envelope) */}
        {count > 1 && (
          <button
            onClick={prev}
            aria-label="Previous announcement"
            tabIndex={hidden ? -1 : 0}
            className="absolute left-0 md:left-2 top-1/2 -translate-y-1/2 min-w-[48px] min-h-[48px] flex items-center justify-center opacity-60 hover:opacity-100 active:scale-90 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1 rounded-sm cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Message */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[8.5px] xs:text-[9.5px] font-bold uppercase leading-tight tracking-[0.06em] sm:gap-x-3 sm:text-[10px] sm:tracking-widest md:flex-nowrap md:gap-3 md:text-[12px] md:leading-none"
        >
          <span className="min-w-0">
            {item.mobileMessage ? (
              <>
                <span className="md:hidden">{item.mobileMessage}</span>
                <span className="hidden md:inline">{item.message}</span>
              </>
            ) : item.message}
          </span>
          {item.ctaLabel && item.href && (
            <>
              <span className="hidden opacity-30 select-none sm:inline" aria-hidden="true">—</span>
              <Link
                href={item.href}
                tabIndex={hidden ? -1 : 0}
                className="underline underline-offset-[3px] decoration-white/40 hover:decoration-white transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1 rounded-sm whitespace-nowrap"
                aria-label={`${item.ctaLabel}: ${item.message}`}
              >
                {item.ctaLabel}
              </Link>
            </>
          )}
        </div>

        {/* Next button (WCAG 2.2 AAA / Apple HIG 48px Envelope) */}
        {count > 1 && (
          <button
            onClick={next}
            aria-label="Next announcement"
            tabIndex={hidden ? -1 : 0}
            className="absolute right-0 md:right-2 top-1/2 -translate-y-1/2 min-w-[48px] min-h-[48px] flex items-center justify-center opacity-60 hover:opacity-100 active:scale-90 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-1 rounded-sm cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Position dots */}
      {count > 1 && (
        <div
          className="absolute bottom-1 left-1/2 -translate-x-1/2 hidden sm:flex gap-1"
          aria-hidden="true"
        >
          {announcements.map((_, i) => (
            <span
              key={i}
              className={`block w-1 h-1 rounded-full transition-opacity duration-300 ${
                i === current ? "bg-white" : "bg-white/30"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
