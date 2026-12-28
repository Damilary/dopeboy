import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getProductBySlug, getFeaturedProducts } from "@/lib/catalog";
import ProductInfoTabs from "@/components/product/ProductInfoTabs";
import ProductCard from "@/components/product/ProductCard";
import ProductCarouselGallery from "@/components/product/ProductCarouselGallery";
import ProductStickyDetails from "@/components/product/ProductStickyDetails";

type ProductPageProps = { params: Promise<{ slug: string }> };
const readProduct = cache(getProductBySlug);

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await readProduct((await params).slug);
  if (!product) return {};

  const title = product.publicName;
  const description = product.publicDescription;
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const origin = configuredOrigin ? URL.parse(configuredOrigin) : null;
  if (!origin || origin.origin !== configuredOrigin ||
      (origin.protocol !== "https:" &&
       (process.env.NODE_ENV === "production" || origin.protocol !== "http:" ||
        !["localhost", "127.0.0.1"].includes(origin.hostname)))) return { title, description };

  const url = new URL(`/product/${encodeURIComponent(product.slug)}`, origin);
  const cover = product.images[0];
  const image = cover && !cover.url.startsWith("//") ? URL.parse(cover.url, origin) : null;
  const shareImage = image && !image.username && !image.password &&
    (image.protocol === "https:" || image.origin === origin.origin) && cover
    ? { url: image.href, alt: cover.altText, width: cover.width, height: cover.height }
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: url.href },
    openGraph: {
      type: "website",
      title,
      description,
      url: url.href,
      images: shareImage ? [shareImage] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await readProduct((await params).slug);

  if (!product) {
    notFound();
  }

  // Related products
  const related = await getFeaturedProducts();
  const filteredRelated = related.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen pt-24 md:pt-36 pb-16 bg-neutral-50/30">
      <div className="container mx-auto px-4 md:px-8 max-w-[1200px]">
        {/* Main Product Layout */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16">
          {/* Left: Gallery (Compact & Swipable) */}
          <div className="w-full lg:w-[50%]">
            <ProductCarouselGallery images={product.images} />
          </div>

          {/* Right: Functional Details (Conversion Focus) & Info Tabs */}
          <div className="w-full lg:w-[50%] xl:w-[45%]">
            <div className="flex flex-col gap-10 lg:sticky lg:top-24 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto no-scrollbar pb-12">
              <ProductStickyDetails product={product} />
              
              <div className="hidden lg:block w-full">
                <ProductInfoTabs product={product} />
              </div>
            </div>
          </div>
        </div>

        {/* Product Spec Tabs (Mobile only - below gallery) */}
        <div className="block lg:hidden mt-12">
          <ProductInfoTabs product={product} />
        </div>

        {/* Related Products */}
        {filteredRelated.length > 0 && (
          <section className="mt-24 pt-16 border-t border-neutral-200">
            <h2 className="text-2xl font-bold tracking-tighter uppercase mb-8 text-neutral-900">
              Concept Picks
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
              {filteredRelated.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
