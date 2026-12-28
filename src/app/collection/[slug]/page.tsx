import { getProductsByCollection, getCollections } from "@/lib/catalog";
import ProductGrid from "@/components/product/ProductGrid";
import { notFound } from "next/navigation";

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const collections = await getCollections();
  const collection = collections.find((c) => c.slug === resolvedParams.slug);

  if (!collection) {
    notFound();
  }

  const products = await getProductsByCollection(resolvedParams.slug);

  return (
    <div className="flex flex-col min-h-screen pt-32 md:pt-36 pb-16">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        <header className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
          <h1 className="font-serif text-4xl font-medium uppercase leading-none tracking-[0.14em] text-neutral-900 md:text-6xl">{collection.name}</h1>
          {collection.description && (
            <p className="mx-auto mt-5 max-w-2xl text-xs leading-relaxed text-neutral-500 md:text-sm">
              {collection.description}
            </p>
          )}
        </header>

        <ProductGrid products={products} categories={[]} contextLabel={collection.name} />
      </div>
    </div>
  );
}
