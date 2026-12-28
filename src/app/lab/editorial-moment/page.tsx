import React from "react";
import Link from "next/link";
import { getProducts } from "@/lib/catalog";
import { getActiveAnnouncements } from "@/data/site-announcements";
import { HERO_CAMPAIGNS } from "@/data/homepage-hero";
import HomepageHero from "@/components/homepage/HomepageHero";
import DropStatement from "@/components/homepage/DropStatement";
import HomepageMerchandising from "@/components/homepage/HomepageMerchandising";
import EditorialProductMoment from "@/components/homepage/EditorialProductMoment";
import CampaignSlider from "@/components/homepage/CampaignSlider";
import NewsletterForm from "@/components/homepage/NewsletterForm";
import MiniCart from "@/components/cart/MiniCart";
import LabChromeController from "@/components/lab/LabChromeController";

export const metadata = {
  title: "Section 04 In-Context Editorial Proving Ground | Dopeboy Lab",
  description:
    "Full in-context homepage sequence experience testing Section 04: The Monolith Split (Asymmetric Diptych) within the complete 7-section flow.",
};

export default async function EditorialMomentLabPage() {
  const products = await getProducts();
  const announcements = getActiveAnnouncements();

  return (
    <LabChromeController announcements={announcements} activeTab="editorial-moment">
      {/* ── Complete In-Context 7-Section Homepage Flow ── */}
      <div className="flex flex-col bg-white">
        {/* Section 01: Hero Campaign (Type B Controlled Sequence) */}
        <HomepageHero campaigns={HERO_CAMPAIGNS} />

        {/* Section 02: Drop Statement (Typographic Brand Voice) */}
        <DropStatement />

        {/* Section 03: Considered Selection Merchandising Grid (Sticky Horizon Bar) */}
        <HomepageMerchandising initialProducts={products} />

        {/* Section 04: NEW FULL-VIEWPORT EDITORIAL PRODUCT MOMENT (THE MONOLITH SPLIT) */}
        <EditorialProductMoment />

        {/* Section 05: Campaign Promo Slider */}
        <CampaignSlider />

        {/* Section 06: Brand POV Belief */}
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
              className="inline-block border border-white text-white px-8 py-3.5 text-xs font-bold uppercase tracking-[0.15em] hover:bg-white hover:text-black transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-4"
            >
              Read Our Story
            </Link>
          </div>
        </section>

        {/* Section 07: Newsletter Invitation */}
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

        {/* Contextual Shopping Trinity */}
        <MiniCart />
      </div>
    </LabChromeController>
  );
}
