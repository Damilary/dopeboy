import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description:
    "Dopeboy is a curated fashion commerce concept dedicated to the intersection of urban culture and elevated design.",
  openGraph: {
    images: [
      {
        url: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=1200&q=85&auto=format&fit=crop",
        width: 1200,
        height: 630,
        alt: "DOPEBOY — About",
      },
    ],
  },
};

export default function AboutPage() {
  return (
    <div className="pt-16">
      {/* Hero */}
      <div className="relative h-[60vh] min-h-[400px] overflow-hidden">
        <Image unoptimized width={1000} height={1000}
          src="https://images.unsplash.com/photo-1617137968427-85924c800a22?w=1400&q=85&auto=format&fit=crop"
          alt="DOPEBOY Brand"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-4">
          <p className="text-xs font-bold tracking-[0.4em] uppercase mb-4 opacity-70">Our Story</p>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter uppercase">
            About DOPEBOY
          </h1>
        </div>
      </div>

      {/* Philosophy */}
      <section className="py-20 px-4 md:px-8 max-w-3xl mx-auto">
        <p className="text-xs font-bold tracking-[0.3em] uppercase text-neutral-400 mb-6 text-center">
          Our Curation Philosophy
        </p>
        <div className="prose prose-lg mx-auto text-neutral-700 leading-relaxed space-y-6">
          <p>
            Dopeboy is a curated fashion commerce concept built at the intersection of urban culture 
            and elevated design. We exist for the person who takes their wardrobe seriously — 
            who understands that what you wear is the first thing the world reads about you.
          </p>
          <p>
            We don&apos;t chase trends. We track trajectories. Every piece in our catalogue has been 
            selected for its quality, construction, and cultural relevance. We work with makers who 
            understand that a garment isn&apos;t a commodity — it&apos;s a position.
          </p>
          <p>
            Our curation process is deliberate. We reject anything that arrives without intention, 
            anything that prioritises margin over craft, and anything that would embarrass the person 
            wearing it six months from now. What remains is what you&apos;ll find here.
          </p>
        </div>
      </section>

      {/* Three pillars */}
      <section className="border-t border-neutral-100 py-20 px-4 md:px-8 bg-neutral-50">
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-12">
          {[
            {
              title: "Quality",
              body: "Every garment passes a material and construction review before it enters our catalogue. We work with manufacturers who can stand behind what they make.",
            },
            {
              title: "Perspective",
              body: "Fashion without a viewpoint is just clothing. We approach each selection with a considered aesthetic vision rooted in contemporary urban culture.",
            },
            {
              title: "Integrity",
              body: "No inflated markups. No misleading claims. Honest pricing, honest product descriptions, and honest relationships with everyone in our supply chain.",
            },
          ].map((pillar) => (
            <div key={pillar.title}>
              <h2 className="text-xl font-bold uppercase tracking-widest mb-4">{pillar.title}</h2>
              <p className="text-neutral-500 leading-relaxed text-sm">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Press / Contact */}
      <section className="bg-neutral-900 text-white py-16 px-4 md:px-8 text-center">
        <p className="text-xs font-bold tracking-[0.3em] uppercase text-neutral-400 mb-4">
          Press & Partnerships
        </p>
        <h2 className="text-2xl font-bold uppercase tracking-tight mb-4">
          Work with Us
        </h2>
        <p className="text-neutral-400 mb-8 max-w-md mx-auto text-sm leading-relaxed">
          For editorial features, collaboration enquiries, or wholesale requests, reach out directly.
        </p>
        <a
          href="mailto:hello@dopeboy.com"
          className="border border-white text-white px-8 py-3.5 text-sm font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors inline-block"
        >
          hello@dopeboy.com
        </a>
      </section>
    </div>
  );
}
