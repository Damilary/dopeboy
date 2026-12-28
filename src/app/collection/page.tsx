import { getProducts, getCategories } from "@/lib/catalog";
import ProductGrid from "@/components/product/ProductGrid";
import { parseCategorySlug, parseShopSort } from "@/lib/shop/query";

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CollectionsPage({ searchParams }: ShopPageProps) {
  const products = await getProducts();
  const categories = await getCategories();
  const params = await searchParams;
  const initialCategory = parseCategorySlug(first(params.category), categories);
  const initialSort = parseShopSort(first(params.sort));

  return (
    <div className="flex flex-col min-h-screen pt-32 md:pt-36 pb-16">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        <header className="mb-8 md:mb-12">
          <h1 className="text-2xl md:text-3xl font-bold tracking-[0.2em] uppercase mb-4 text-neutral-900">Collections</h1>
          <p className="text-neutral-500 max-w-xl text-xs md:text-sm">
            Curated pieces from our latest drops. Explore the narrative behind each collection.
          </p>
        </header>

        <ProductGrid
          products={products}
          categories={categories}
          initialCategory={initialCategory}
          initialSort={initialSort}
        />
      </div>
    </div>
  );
}
