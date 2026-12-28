import { getProducts, getCategories } from "@/lib/catalog";
import ProductGrid from "@/components/product/ProductGrid";
import { parseCategorySlug, parseShopSort } from "@/lib/shop/query";

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const products = await getProducts();
  const categories = await getCategories();
  const params = await searchParams;
  const initialCategory = parseCategorySlug(first(params.category), categories);
  const initialSort = parseShopSort(first(params.sort));

  return (
    <div className="flex flex-col min-h-screen pt-32 md:pt-36 pb-16">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        <header className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
          <h1 className="font-serif text-4xl font-medium uppercase leading-none tracking-[0.14em] text-neutral-900 md:text-6xl">Shop All</h1>
          <p className="mx-auto mt-5 max-w-2xl text-xs leading-relaxed text-neutral-500 md:text-sm">
            Explore the seeded concept catalogue. Prices, availability, and merchandising labels are illustrative beta data.
          </p>
        </header>

        <ProductGrid
          products={products}
          categories={categories}
          initialCategory={initialCategory}
          initialSort={initialSort}
          contextLabel="All Products"
        />
      </div>
    </div>
  );
}
