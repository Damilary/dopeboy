"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-neutral-900 text-white py-16 md:py-24">
      <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="flex flex-col gap-6">
          <Link href="/" className="text-2xl font-bold tracking-tighter uppercase">
            DOPEBOY
          </Link>
          <p className="text-sm text-neutral-400 max-w-xs">
            Premium fashion commerce concept. Curated style, modern editorial perspective.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="font-semibold uppercase tracking-widest text-sm text-neutral-500">Shop</h3>
          <Link href="/collection/new-arrivals" className="text-sm hover:text-white transition-colors text-neutral-300">New Arrivals</Link>
          <Link href="/collection/streetwear" className="text-sm hover:text-white transition-colors text-neutral-300">Streetwear</Link>
          <Link href="/shop" className="text-sm hover:text-white transition-colors text-neutral-300">All Products</Link>
          <Link href="/collection/essentials" className="text-sm hover:text-white transition-colors text-neutral-300">Essentials</Link>
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="font-semibold uppercase tracking-widest text-sm text-neutral-500">Support</h3>
          <Link href="/support" className="text-sm hover:text-white transition-colors text-neutral-300">Beta Status</Link>
          <Link href="/support" className="text-sm hover:text-white transition-colors text-neutral-300">Commerce Limitations</Link>
          <Link href="/support" className="text-sm hover:text-white transition-colors text-neutral-300">Contact Status</Link>
        </div>

        <div className="flex flex-col gap-6">
          <h3 className="font-semibold uppercase tracking-widest text-sm text-neutral-500">Newsletter</h3>
          <p className="text-sm text-neutral-400">Newsletter signup will open after the commerce pilot is verified.</p>
          <form className="flex min-w-0" aria-label="Newsletter signup unavailable">
            <input 
              type="email" 
              placeholder="Email address" 
              disabled
              className="bg-transparent border-b border-neutral-700 py-2 flex-1 min-w-0 text-sm outline-none placeholder:text-neutral-500 disabled:cursor-not-allowed"
            />
            <button type="button" disabled className="shrink-0 uppercase text-[10px] font-bold tracking-wider px-3 border-b border-neutral-700 text-neutral-500 disabled:cursor-not-allowed">
              Coming soon
            </button>
          </form>
        </div>
      </div>
      <div className="container mx-auto px-6 mt-16 pt-8 border-t border-neutral-800 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-xs text-neutral-500">© {new Date().getFullYear()} Dopeboy. All rights reserved.</p>
        <p className="text-xs text-neutral-600">Privacy and terms pages are pending publication.</p>
      </div>
    </footer>
  );
}
