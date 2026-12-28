import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

const CATEGORY_LINKS = [
  { label: "T-Shirts", slug: "t-shirts" },
  { label: "Polos", slug: "polos" },
  { label: "Knitwear", slug: "knitwear" },
  { label: "Accessories", slug: "accessories" },
];

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center px-4 md:px-8 py-24 text-center bg-white">
      <div className="max-w-2xl w-full mx-auto flex flex-col items-center">
        <div aria-hidden="true" className="w-24 h-24 mb-10 border-2 border-neutral-900 flex items-center justify-center relative overflow-hidden bg-neutral-50">
          <Search className="w-8 h-8 text-neutral-900" />
          <div className="absolute w-full h-[2px] bg-neutral-900 top-1/2 -translate-y-1/2 -rotate-45" />
        </div>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase mb-6 text-neutral-900">
          Off The Grid
        </h1>

        <p className="text-sm md:text-base text-neutral-500 max-w-md mx-auto mb-12 leading-relaxed">
          The page you are looking for has moved or does not exist. Explore the current concept catalogue instead.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-sm">
          <Link href="/shop" className="flex-1 bg-neutral-900 text-white px-8 py-4 flex items-center justify-center gap-2 text-[12px] font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            Shop All <ArrowRight aria-hidden="true" className="w-4 h-4" />
          </Link>
          <Link href="/" className="flex-1 bg-white border border-neutral-900 text-neutral-900 px-8 py-4 text-[12px] font-bold uppercase tracking-widest hover:bg-neutral-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            Return Home
          </Link>
        </div>

        <nav aria-label="Catalogue categories" className="mt-20 pt-10 border-t border-neutral-100 w-full text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-6">Explore Categories</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-4">
            {CATEGORY_LINKS.map((category) => (
              <Link key={category.slug} href={`/shop?category=${category.slug}`} className="min-h-6 text-[11px] font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-900 hover:underline underline-offset-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                {category.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </main>
  );
}
