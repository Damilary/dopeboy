import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Blog",
  description: "Fashion perspectives, drop announcements, and style guides from the DOPEBOY editorial team.",
};

const ARTICLES = [
  {
    slug: "building-a-wardrobe-with-intention",
    title: "Building a Wardrobe with Intention",
    excerpt: "The most expensive wardrobe mistake isn't buying something cheap — it's buying something without purpose. Here's how we think about building a collection that lasts.",
    coverImage: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&q=80&auto=format&fit=crop",
    category: "Style Guide",
    publishedAt: "2025-07-18",
    readTime: "5 min read",
  },
  {
    slug: "the-quiet-radiance-drop",
    title: "Drop Announcement: Quiet Radiance",
    excerpt: "A collection built around restraint. Seven pieces. No logos. No noise. Just form, fabric, and the confidence that comes from wearing something made properly.",
    coverImage: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&q=80&auto=format&fit=crop",
    category: "Drop Announcement",
    publishedAt: "2025-07-10",
    readTime: "3 min read",
  },
  {
    slug: "why-streetwear-grew-up",
    title: "Why Streetwear Grew Up",
    excerpt: "The era of logo-forward, hype-driven streetwear is over. What's replacing it is more interesting, more wearable, and considerably better made.",
    coverImage: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=800&q=80&auto=format&fit=crop",
    category: "Fashion Perspective",
    publishedAt: "2025-07-03",
    readTime: "7 min read",
  },
  {
    slug: "denim-as-foundation",
    title: "Denim as Foundation",
    excerpt: "A good pair of jeans is the most versatile thing in any wardrobe. We break down how to find the right cut, weight, and wash for your build and lifestyle.",
    coverImage: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80&auto=format&fit=crop",
    category: "Style Guide",
    publishedAt: "2025-06-26",
    readTime: "6 min read",
  },
  {
    slug: "after-dark-editorial",
    title: "After Dark: An Editorial",
    excerpt: "The hours after sunset demand a different kind of dress. Fluid fabrics, refined cuts, and the confidence to hold a room without trying.",
    coverImage: "https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80&auto=format&fit=crop",
    category: "Community",
    publishedAt: "2025-06-14",
    readTime: "4 min read",
  },
  {
    slug: "the-case-for-quality-over-quantity",
    title: "The Case for Quality Over Quantity",
    excerpt: "Six well-chosen pieces will outperform sixty cheap ones, in every context, every season, every year. Here's the data to back it up.",
    coverImage: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&q=80&auto=format&fit=crop",
    category: "Fashion Perspective",
    publishedAt: "2025-06-01",
    readTime: "8 min read",
  },
];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-NG", {
    day: "numeric", month: "long", year: "numeric",
  });
}

export default function JournalPage() {
  const [hero, ...rest] = ARTICLES;

  return (
    <div className="pt-32 md:pt-36 pb-16">
      {/* Header */}
      <div className="px-4 md:px-8 pb-8 border-b border-neutral-100">
        <div className="max-w-[1440px] mx-auto flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-neutral-400 mb-2">Editorial</p>
            <h1 className="text-3xl md:text-4xl font-bold tracking-[0.2em] uppercase text-neutral-900">Blog</h1>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        {/* Hero article */}
        <Link href={`/journal/${hero.slug}`} className="group block mb-12 md:mb-16">
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="aspect-[4/3] overflow-hidden bg-neutral-100 rounded-[16px] shadow-[0_16px_48px_rgba(0,0,0,0.04)] transition-all duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_64px_rgba(0,0,0,0.08)]">
              <Image unoptimized width={1000} height={1000}
                src={hero.coverImage}
                alt={hero.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <span className="text-[10px] font-bold tracking-widest uppercase text-neutral-400 mb-3">
                {hero.category}
              </span>
              <h2 className="text-3xl md:text-4xl font-serif font-bold tracking-tight leading-tight mb-4 group-hover:text-neutral-600 transition-colors">
                {hero.title}
              </h2>
              <p className="text-neutral-600 leading-relaxed mb-6 text-[13px] md:text-sm">
                {hero.excerpt}
              </p>
              <div className="flex items-center gap-3 text-[11px] text-neutral-400 font-medium">
                <span>{formatDate(hero.publishedAt)}</span>
                <span>·</span>
                <span>{hero.readTime}</span>
              </div>
            </div>
          </div>
        </Link>

        {/* Grid */}
        <div className="border-t border-neutral-100 pt-12">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {rest.map((article) => (
              <Link key={article.slug} href={`/journal/${article.slug}`} className="group flex flex-col">
                <div className="aspect-[4/3] overflow-hidden bg-neutral-100 mb-6 rounded-[16px] shadow-[0_16px_48px_rgba(0,0,0,0.04)] transition-all duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_64px_rgba(0,0,0,0.08)]">
                  <Image unoptimized width={1000} height={1000}
                    src={article.coverImage}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[10px] font-bold tracking-widest uppercase text-neutral-400 mb-2 block">
                  {article.category}
                </span>
                <h3 className="text-xl font-serif font-bold leading-snug mb-2 group-hover:text-neutral-600 transition-colors">
                  {article.title}
                </h3>
                <p className="text-[13px] text-neutral-600 leading-relaxed line-clamp-2 mb-4">
                  {article.excerpt}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-neutral-400 mt-auto font-medium">
                  <span>{formatDate(article.publishedAt)}</span>
                  <span>·</span>
                  <span>{article.readTime}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
