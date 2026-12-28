import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

const ARTICLES = [
  {
    slug: "building-a-wardrobe-with-intention",
    title: "Building a Wardrobe with Intention",
    excerpt: "The most expensive wardrobe mistake isn't buying something cheap — it's buying something without purpose.",
    coverImage: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=85&auto=format&fit=crop",
    category: "Style Guide",
    publishedAt: "2025-07-18",
    readTime: "5 min read",
    body: `The most expensive wardrobe mistake isn't buying something cheap — it's buying something without purpose. A ₦5,000 piece that gets worn twice a week is infinitely more valuable than a ₦150,000 piece worn once for an occasion and forgotten.

Intention starts with understanding your actual life. Not the life you imagine you lead, or the life you wish you led — your actual day-to-day. What surfaces do you move through? What impressions do you want to create? What compromises are you actually willing to make for comfort?

From there, the curation process becomes simpler. You build outward from a core of neutral, well-made basics — quality tees, a great pair of trousers, one reliable outerwear piece. Everything else is detail. The pieces that make a statement should work with what's already there, not fight against it.

The result is a wardrobe that always works, because every element was chosen with the others in mind.`,
  },
  {
    slug: "the-quiet-radiance-drop",
    title: "Drop Announcement: Quiet Radiance",
    excerpt: "A collection built around restraint.",
    coverImage: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=1400&q=85&auto=format&fit=crop",
    category: "Drop Announcement",
    publishedAt: "2025-07-10",
    readTime: "3 min read",
    body: `Quiet Radiance is seven pieces. No logos. No noise. Just form, fabric, and the confidence that comes from wearing something made properly.

The collection was built around a simple question: what does restraint look like when it's intentional rather than accidental? The answer is in the details — the weight of the fabric, the precision of the seams, the way each silhouette sits.

Every piece in Quiet Radiance is designed to be worn for years, not seasons. The palette is limited by design: four neutrals, one tone, zero compromises.

Available exclusively online. Limited quantities. No restocks.`,
  },
  {
    slug: "why-streetwear-grew-up",
    title: "Why Streetwear Grew Up",
    excerpt: "The era of logo-forward, hype-driven streetwear is over.",
    coverImage: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1400&q=85&auto=format&fit=crop",
    category: "Fashion Perspective",
    publishedAt: "2025-07-03",
    readTime: "7 min read",
    body: `The era of logo-forward, hype-driven streetwear is over. What's replacing it is more interesting, more wearable, and considerably better made.

For a decade, the defining aesthetic of streetwear was excess: oversized graphics, prominent branding, the visual grammar of scarcity and release culture. The pieces were conversation starters in the most literal sense — they announced themselves before the person wearing them could.

Something shifted around 2022. The most culturally relevant pieces stopped shouting. They started speaking. The shift wasn't toward boring minimalism — it was toward considered quietness. Garments that communicated through construction rather than branding.

In Lagos, in Accra, in Nairobi — the most sophisticated dressers were already ahead of this curve. African urban fashion has always understood that quality speaks without explanation.

The rest of the world is catching up.`,
  },
  {
    slug: "denim-as-foundation",
    title: "Denim as Foundation",
    excerpt: "A good pair of jeans is the most versatile thing in any wardrobe.",
    coverImage: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=1400&q=85&auto=format&fit=crop",
    category: "Style Guide",
    publishedAt: "2025-06-26",
    readTime: "6 min read",
    body: `A good pair of jeans is the most versatile thing in any wardrobe. We break down how to find the right cut, weight, and wash for your build and lifestyle.

Weight matters first. Lightweight denim (under 12oz) drapes softly and is ideal for warmer climates. Medium weight (12–14oz) holds its shape better and ages more gracefully. Heavy selvedge (14oz+) is for the committed — it requires a break-in period but the patina it develops is irreplaceable.

Cut is personal, but there are principles. Relaxed fits read as more casual and more contemporary. Slim cuts look sharper but require more styling confidence. Wide leg is back, properly, and it works best when balanced against a cleaner top half.

Wash sets the register. Raw indigo is formal-adjacent. Mid wash is the workhorse — goes anywhere, says everything. Black denim is evening-capable. Vintage wash is the easiest to wear.

Buy one pair. Wear it consistently. That's the edit.`,
  },
  {
    slug: "after-dark-editorial",
    title: "After Dark: An Editorial",
    excerpt: "The hours after sunset demand a different kind of dress.",
    coverImage: "https://images.unsplash.com/photo-1529139574466-a303027202ea?w=1400&q=85&auto=format&fit=crop",
    category: "Community",
    publishedAt: "2025-06-14",
    readTime: "4 min read",
    body: `The hours after sunset demand a different kind of dress. Fluid fabrics, refined cuts, and the confidence to hold a room without trying.

Evening dressing is misunderstood. It's not about formality — formality is daytime's concern. Evening is about atmosphere. The way fabric moves under low light. The weight of a garment against your shoulders when the temperature drops.

Our After Dark collection was shot in Lagos between 10pm and 4am — the hours the city actually lives in. The palette comes from that context: deep indigo, champagne, obsidian black. Fabrics chosen for how they respond to candlelight and the movement of dancing.

Dress for the hours you actually inhabit.`,
  },
  {
    slug: "the-case-for-quality-over-quantity",
    title: "The Case for Quality Over Quantity",
    excerpt: "Six well-chosen pieces will outperform sixty cheap ones.",
    coverImage: "https://images.unsplash.com/photo-1483985988355-763728e1000b?w=1400&q=85&auto=format&fit=crop",
    category: "Fashion Perspective",
    publishedAt: "2025-06-01",
    readTime: "8 min read",
    body: `Six well-chosen pieces will outperform sixty cheap ones, in every context, every season, every year.

The mathematics of fast fashion are designed to obscure this reality. A ₦3,000 tee seems like a bargain until you're replacing it three times a year. A ₦25,000 heavyweight cotton piece that lasts four years costs less per wear than almost any fast fashion alternative.

But cost-per-wear only captures part of the value proposition. Quality clothing fits better — it's cut with more precision, from fabrics with more structural integrity. It ages better — a well-made garment develops character; a cheap one just deteriorates. It signals differently — there's a register of confidence that comes from wearing something properly made.

The case for quality isn't moral superiority. It's simple arithmetic, played out over time.`,
  },
];

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      images: [{ url: article.coverImage, width: 1200, height: 630, alt: article.title }],
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();

  const related = ARTICLES.filter((a) => a.slug !== slug).slice(0, 2);

  return (
    <div className="pt-32 md:pt-36 pb-16">
      {/* Full-bleed cover */}
      <div className="relative h-[50vh] min-h-[380px] overflow-hidden">
        <Image unoptimized width={1000} height={1000}
          src={article.coverImage}
          alt={article.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-0 flex items-end px-4 md:px-8 pb-10 max-w-3xl mx-auto w-full">
          <div className="text-white">
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-white/60 mb-3 block">
              {article.category}
            </span>
            <h1 className="text-3xl md:text-5xl font-serif font-bold tracking-tight">{article.title}</h1>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 border-b border-neutral-100 flex items-center justify-between text-xs text-neutral-400">
        <span>
          {new Date(article.publishedAt).toLocaleDateString("en-NG", {
            day: "numeric", month: "long", year: "numeric",
          })}
          {" · "}
          {article.readTime}
        </span>
        <Link href="/journal" className="flex items-center gap-1.5 hover:text-neutral-700 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Journal
        </Link>
      </div>

      {/* Body */}
      <article className="max-w-3xl mx-auto px-4 md:px-8 py-12">
        <div className="max-w-none">
          {article.body.split("\n\n").map((para, i) => (
            <p key={i} className="mb-6 text-neutral-600 leading-relaxed text-[13px] md:text-[14px]">
              {para}
            </p>
          ))}
        </div>
      </article>

      {/* Related */}
      {related.length > 0 && (
        <div className="border-t border-neutral-100 py-12 px-4 md:px-8">
          <div className="max-w-3xl mx-auto">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-neutral-400 mb-8">
              Continue Reading
            </p>
            <div className="grid sm:grid-cols-2 gap-8">
              {related.map((a) => (
                <Link key={a.slug} href={`/journal/${a.slug}`} className="group flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden bg-neutral-100 mb-4 rounded-[16px] shadow-[0_16px_48px_rgba(0,0,0,0.04)] transition-all duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_64px_rgba(0,0,0,0.08)]">
                    <Image unoptimized width={1000} height={1000}
                      src={a.coverImage}
                      alt={a.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[10px] text-neutral-400 uppercase tracking-widest">{a.category}</span>
                  <h3 className="font-serif font-bold text-lg mt-1 group-hover:text-neutral-600 transition-colors">{a.title}</h3>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
