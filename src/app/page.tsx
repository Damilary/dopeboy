import Link from "next/link";
import HomepageHero from "@/components/homepage/HomepageHero";
import DropStatement from "@/components/homepage/DropStatement";
import HomepageMerchandising from "@/components/homepage/HomepageMerchandising";
import NewsletterForm from "@/components/homepage/NewsletterForm";
import CampaignSlider from "@/components/homepage/CampaignSlider";
import NewVibesBanner from "@/components/homepage/NewVibesBanner";
import MiniCart from "@/components/cart/MiniCart";
import { HERO_CAMPAIGNS } from "@/data/homepage-hero";
import { getProducts } from "@/lib/catalog";

export default async function HomePage() {
  const products = await getProducts();

  return (
    <div className="flex flex-col bg-white">
      {/* 1. Hero Campaign (Type B Controlled Sequence) */}
      <HomepageHero campaigns={HERO_CAMPAIGNS} />

      {/* 2. Drop Statement (Typographic Brand Voice) */}
      <DropStatement />

      {/* 3. Section 03: Considered Selection Merchandising Grid (Sticky Horizon Bar) */}
      <HomepageMerchandising initialProducts={products} />

      {/* 4. New Vibes Editorial Banner */}
      <NewVibesBanner />

      {/* 5. Campaign Promo Slider */}
      <CampaignSlider />

      {/* 6. Brand POV Belief (Differentiation Engine) */}
      <section className="py-16 md:py-24 px-4 md:px-8 border-t border-neutral-100 bg-neutral-950 text-white">
        <div className="max-w-4xl mx-auto text-center py-6">
          <p className="text-xs font-bold tracking-[0.15em] uppercase text-neutral-500 mb-8">
            Brand Belief
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tighter uppercase leading-[1.1] mb-8 max-w-2xl mx-auto">
            Not just what you wear. How you move. How you show up. How you&apos;re remembered.
          </h2>
          <p className="text-neutral-400 leading-relaxed mb-10 max-w-xl mx-auto text-sm md:text-base">
            Dopeboy is a curated fashion commerce concept dedicated to the intersection of 
            urban culture and elevated design. We source with intention, present with care, 
            and deliver experiences that make you look twice.
          </p>
          <Link
            href="/about"
            className="inline-flex items-center justify-center min-h-[48px] border border-white text-white px-8 py-3.5 text-xs font-bold uppercase tracking-[0.15em] hover:bg-white hover:text-black active:bg-white active:text-black active:scale-[0.98] transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-4 cursor-pointer w-full max-w-[260px] sm:w-auto"
          >
            Read Our Story
          </Link>
        </div>
      </section>

      {/* 7. Newsletter preview */}
      <section className="bg-neutral-900 text-white py-16 md:py-24 px-4 md:px-8">
        <div className="max-w-xl mx-auto text-center">
          <p className="text-xs font-bold tracking-[0.15em] uppercase text-neutral-400 mb-4">
            First Access
          </p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter uppercase mb-4">
            Get First Access
          </h2>
          <p className="text-neutral-400 mb-8 leading-relaxed">
            New drops, selected edits, and the pieces worth knowing about.
          </p>
          <NewsletterForm />
        </div>
      </section>

      {/* 8. Contextual Shopping Trinity (Bounded to Homepage) */}
      <MiniCart />
    </div>
  );
}
