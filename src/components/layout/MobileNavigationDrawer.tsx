"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MOBILE_NAV_SECTIONS } from "@/data/site-navigation";
import useFocusTrap from "@/lib/hooks/useFocusTrap";

interface MobileNavigationDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TRANSITION = { type: "tween" as const, ease: [0.16, 1, 0.3, 1] as [number, number, number, number], duration: 0.4 };

// Reduced-motion variant: instant appear/disappear
export default function MobileNavigationDrawer({ open, onClose }: MobileNavigationDrawerProps) {
  const drawerRef = useFocusTrap<HTMLElement>(open, onClose);

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  const [primarySection, ...restSections] = MOBILE_NAV_SECTIONS;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="drawer-backdrop"
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.nav
            key="drawer-panel"
            ref={drawerRef}
            tabIndex={-1}
            aria-label="Mobile navigation"
            role="navigation"
            className="fixed top-0 left-0 bottom-0 w-[88vw] max-w-[380px] bg-white border-r border-neutral-200 shadow-2xl z-50 flex flex-col overflow-y-auto outline-none"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={TRANSITION}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 h-[60px] pt-[env(safe-area-inset-top,0px)] border-b border-neutral-100 flex-shrink-0">
              <Link
                href="/"
                onClick={onClose}
                className="text-[18px] font-black tracking-[-0.05em] uppercase text-neutral-900"
              >
                DOPEBOY
              </Link>
              <button
                onClick={onClose}
                aria-label="Close navigation menu"
                className="min-w-[48px] min-h-[48px] -mr-3 rounded-full flex items-center justify-center hover:bg-neutral-100 active:scale-95 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search entry point */}
            <div className="px-6 py-4 border-b border-neutral-100 flex-shrink-0">
              <Link
                href="/search"
                onClick={onClose}
                className="flex items-center gap-3 text-neutral-400 hover:text-neutral-900 transition-colors group min-h-[44px]"
              >
                <Search className="w-4 h-4 group-hover:text-neutral-900 transition-colors" />
                <span className="text-[13px] tracking-wide">Search products…</span>
              </Link>
            </div>

            {/* Scrollable content with overscroll containment */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              {/* Primary links — rendered large with 48px touch envelopes */}
              <div className="px-6 pt-6 pb-4">
                <div className="flex flex-col">
                  {primarySection.links.map((link) => (
                    <Link
                      key={link.href + link.label}
                      href={link.href}
                      onClick={onClose}
                      className="min-h-[48px] flex items-center py-2.5 text-[20px] font-black tracking-[-0.03em] uppercase text-neutral-900 hover:text-neutral-400 active:text-neutral-500 transition-colors leading-none border-b border-neutral-50 last:border-b-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 focus-visible:outline-offset-2 rounded-sm"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Secondary sections with 44px touch targets */}
              {restSections.map((section) => (
                <div key={section.heading} className="px-6 py-4 border-t border-neutral-100">
                  {section.heading && (
                    <p className="text-[10px] font-black tracking-[0.2em] uppercase text-neutral-400 mb-2">
                      {section.heading}
                    </p>
                  )}
                  <div className="flex flex-col gap-0">
                    {section.links.map((link) => (
                      <Link
                        key={link.href + link.label}
                        href={link.href}
                        onClick={onClose}
                        className="min-h-[44px] flex items-center py-2 text-[14px] text-neutral-600 hover:text-neutral-900 active:text-neutral-950 transition-colors leading-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 focus-visible:outline-offset-2 rounded-sm"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer with Safe Area Bottom Inset */}
            <div className="px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] border-t border-neutral-100 flex-shrink-0 flex items-center justify-between">
              <p className="text-[10px] text-neutral-400 uppercase tracking-[0.15em]">
                © {new Date().getFullYear()} DOPEBOY
              </p>
              {/* Social placeholder */}
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Dopeboy on Instagram"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-2 text-neutral-400 hover:text-neutral-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900 rounded-sm"
              >
                {/* Instagram icon — lucide-react does not export Instagram */}
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
            </div>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}
