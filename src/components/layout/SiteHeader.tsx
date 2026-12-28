"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cartStore";
import CartDrawer from "@/components/cart/CartDrawer";
import DesktopMegaMenu from "@/components/layout/DesktopMegaMenu";
import MobileNavigationDrawer from "@/components/layout/MobileNavigationDrawer";

interface SiteHeaderProps {
  /** Current announcement bar height in px — controls the header's top offset.
   *  Passed from TopShell which coordinates scroll-based visibility. */
  announcementHeight?: number;
  /** Force the header to behave like on homepage (transparent until scroll) even on non-root paths like lab in-context testing */
  forceTransparentUntilScroll?: boolean;
}

export default function SiteHeader({
  announcementHeight = 0,
  forceTransparentUntilScroll = false,
}: SiteHeaderProps) {
  const { itemCount, openCart } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Determine if we're on the homepage or in an in-context lab proving ground — transparent header on load
  const isHomepage = pathname === "/" || forceTransparentUntilScroll;

  // Solid header on all inner pages; transparent on homepage until scrolled
  const solidFromLoad = !isHomepage;
  const isSolid = solidFromLoad || scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // init
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const headerBg = isSolid
    ? "bg-white/80 backdrop-blur-md saturate-[1.8] border-b border-neutral-200/50"
    : "bg-transparent";

  const wordmarkColor = isSolid ? "text-neutral-900" : "text-white";
  const iconColor = isSolid
    ? "text-neutral-800 hover:text-neutral-900 hover:bg-neutral-100"
    : "text-white hover:text-white hover:bg-white/10";
  const hamburgerColor = isSolid
    ? "text-neutral-800 hover:bg-neutral-100"
    : "text-white hover:bg-white/10";

  return (
    <>
      {/* ── Main header shell (Mobile 60px / Desktop 72px) ── */}
      <header
        id="site-header"
        className={`fixed left-0 right-0 z-30 transition-all duration-300 h-[60px] md:h-[72px] ${headerBg}`}
        style={{
          top: announcementHeight,
          transition: "top 0.28s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s, border-color 0.3s, box-shadow 0.3s",
        }}
      >
        {/* Contrast Scrim Lock: Guarantees >= 4.5:1 text/icon contrast when header is transparent over hero slides */}
        {!isSolid && (
          <div 
            aria-hidden="true" 
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 via-black/15 to-transparent transition-opacity duration-300"
          />
        )}

        <div
          className="container mx-auto px-4 md:px-6 lg:px-8 h-full flex items-center relative z-10"
          style={{ maxWidth: "1440px" }}
        >
          {/* ── Left region: hamburger (mobile) / mega-menu (desktop) ── */}
          <div className="flex items-center flex-1 h-full relative">
            {/* Mobile hamburger (WCAG 2.2 AAA & Apple HIG 48px min touch target envelope) */}
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-navigation"
              className={`xl:hidden min-w-[48px] min-h-[48px] flex items-center justify-center -ml-2.5 rounded-full transition-colors ${hamburgerColor} focus-visible:outline focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-1 active:scale-95`}
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Desktop mega-menu navigation */}
            <DesktopMegaMenu scrolled={isSolid} />
          </div>

          {/* ── Center: Wordmark (absolutely centred to prevent shift) ── */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
            <Link
              href="/"
              className={`pointer-events-auto text-[18px] md:text-[20px] font-black tracking-[-0.05em] uppercase transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${wordmarkColor}`}
              aria-label="DOPEBOY — Back to homepage"
            >
              DOPEBOY
            </Link>
          </div>

          {/* ── Right region: search + cart (WCAG 2.2 AAA & Apple HIG 48px min touch targets) ── */}
          <div className="flex items-center gap-1 flex-1 justify-end">
            {/* Search */}
            <button
              onClick={() => router.push("/search")}
              aria-label="Search"
              className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full transition-colors ${iconColor} focus-visible:outline focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-1 active:scale-95`}
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Cart */}
            <button
              onClick={openCart}
              aria-label={`Open bag — ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
              className={`relative min-w-[48px] min-h-[48px] flex items-center justify-center rounded-full transition-colors ${iconColor} focus-visible:outline focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-1 cursor-pointer active:scale-95`}
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] rounded-full bg-neutral-900 text-white text-[10px] font-black flex items-center justify-center px-0.5 border-2 border-white leading-none pointer-events-none"
                >
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile Navigation Drawer ── */}
      <MobileNavigationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {/* ── Cart Drawer ── */}
      <CartDrawer />
    </>
  );
}
