"use client";
import Image from "next/image";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { DESKTOP_NAV } from "@/data/site-navigation";

interface DesktopMegaMenuProps {
  scrolled: boolean;
}

export default function DesktopMegaMenu({ scrolled }: DesktopMegaMenuProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const pathname = usePathname();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const textClass = scrolled
    ? "text-neutral-800 hover:text-neutral-900"
    : "text-white/90 hover:text-white";

  // Close menus on route change
  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  // Keyboard: Escape closes
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleMouseEnter = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenMenu(label);
  };

  const handleMouseLeave = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpenMenu(null), 220);
  }, []);

  const handleMenuMouseEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  return (
    <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-0 h-full relative">
      {DESKTOP_NAV.map((item) => {
        const hasMenu = item.groups && item.groups.length > 0;
        const isOpen = openMenu === item.label;
        const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

        return (
          <div
            key={item.label}
            className="h-full flex items-center"
            onMouseEnter={() => hasMenu && handleMouseEnter(item.label)}
            onMouseLeave={hasMenu ? handleMouseLeave : undefined}
          >
            <div className="flex items-center h-full relative group cursor-pointer">
              {/* Direct link */}
              <Link
                href={item.href}
                className={`flex items-center text-[13px] font-bold tracking-[0.06em] uppercase transition-all pl-3 pr-1 py-2 h-full leading-none ${textClass}`}
              >
                {item.label}
              </Link>
              
              {/* Clickable Arrow to toggle dropdown */}
              {hasMenu && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isOpen) {
                      setOpenMenu(null);
                    } else {
                      if (closeTimer.current) clearTimeout(closeTimer.current);
                      setOpenMenu(item.label);
                    }
                  }}
                  className={`flex items-center justify-center pr-3 pl-1 py-2 h-full ${textClass}`}
                  aria-expanded={isOpen}
                  aria-label={`Toggle ${item.label} menu`}
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 stroke-[2] ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
              )}

              {/* Animated underline (breathes from center) */}
              <span 
                className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] bg-current transition-all duration-300 pointer-events-none ${textClass} ${
                  isActive || isOpen ? "w-full" : "w-0 group-hover:w-full"
                }`}
              />
            </div>

            {/* Mega-menu panel */}
            {hasMenu && (
              <div
                aria-hidden={!isOpen}
                inert={!isOpen}
                onMouseEnter={handleMenuMouseEnter}
                onMouseLeave={handleMouseLeave}
                className={`absolute top-full left-0 min-w-[520px] bg-white border border-neutral-200 shadow-2xl z-[35] transition-all duration-200 ease-out ${
                  isOpen
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 -translate-y-2 pointer-events-none"
                }`}
              >
                <div className="p-8 flex gap-8">
                  {/* Navigation groups */}
                  {item.groups!.map((group) => (
                    <div key={group.heading} className="flex-1 min-w-[140px]">
                      <p className="text-[10px] font-black tracking-[0.2em] uppercase text-neutral-400 mb-4">
                        {group.heading}
                      </p>
                      <ul className="flex flex-col gap-2.5">
                        {group.links.map((link) => (
                          <li key={link.href + link.label}>
                            <Link
                              href={link.href}
                              onClick={() => setOpenMenu(null)}
                              className="text-[13px] text-neutral-700 hover:text-neutral-900 transition-colors leading-snug block focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 focus-visible:outline-offset-1 rounded-sm"
                            >
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  {/* Optional editorial card */}
                  {item.editorial && (
                    <div className="flex-shrink-0 w-[200px] border-l border-neutral-100 pl-8">
                      <p className="text-[10px] font-black tracking-[0.2em] uppercase text-neutral-400 mb-4">
                        The Edit
                      </p>
                      <Link
                        href={item.editorial.href}
                        onClick={() => setOpenMenu(null)}
                        className="block group focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 focus-visible:outline-offset-1 rounded-sm"
                      >
                        <div className="w-full aspect-[4/5] bg-neutral-100 mb-3 overflow-hidden">
                          <Image unoptimized width={1000} height={1000}
                            src="https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=400&q=80&auto=format&fit=crop"
                            alt={item.editorial.label}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <p className="text-[13px] font-semibold text-neutral-900 group-hover:text-neutral-600 transition-colors leading-snug mb-1">
                          {item.editorial.label}
                        </p>
                        <p className="text-[11px] text-neutral-500 group-hover:text-neutral-700 transition-colors leading-snug">
                          {item.editorial.sub}
                        </p>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
