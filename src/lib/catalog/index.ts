import type { ProductCategory, Collection, SearchResult, PublicProduct } from "@/types/commerce";
import { ProductService } from "@/lib/services/product.service";
import type { ProductFilters } from "@/lib/db/repositories/product.repository";

const productService = new ProductService();

function getAllProducts(filters: Pick<ProductFilters, "category" | "collection"> = {}): PublicProduct[] {
  const first = productService.getProducts({ ...filters, page: 1, limit: 100 });
  const products: PublicProduct[] = [];
  const seen = new Set<string>();
  const append = (page: PublicProduct[]) => {
    for (const product of page) {
      if (!seen.has(product.id)) {
        seen.add(product.id);
        products.push(product);
      }
    }
  };
  append(first.products);
  for (let page = 2; page <= first.totalPages; page++) {
    append(productService.getProducts({ ...filters, page, limit: 100 }).products);
  }
  return products;
}

/**
 * Server-side catalogue access. The SQLite catalogue is the runtime source of
 * truth; src/lib/catalog/data.ts remains the reviewed seed/import fixture.
 */
export async function getProducts(): Promise<PublicProduct[]> {
  return getAllProducts();
}

export async function getProductBySlug(slug: string): Promise<PublicProduct | undefined> {
  return productService.getProductBySlug(slug) || undefined;
}

export async function getFeaturedProducts(): Promise<PublicProduct[]> {
  return productService.getProducts({ featured: true, limit: 8 }).products;
}

export async function getProductsByCategory(categorySlug: string): Promise<PublicProduct[]> {
  return getAllProducts({ category: categorySlug });
}

export async function getProductsByCollection(collectionSlug: string): Promise<PublicProduct[]> {
  return getAllProducts({ collection: collectionSlug });
}

export async function getCategories(): Promise<(ProductCategory & { productCount?: number })[]> {
  return productService.getCategories();
}

export async function getCollections(): Promise<(Collection & { productCount?: number })[]> {
  return productService.getCollections();
}

export async function searchProducts(query: string): Promise<SearchResult> {
  const { products, total } = productService.getProducts({ search: query, limit: 100 });
  const categories = productService
    .getCategories()
    .filter((category) => category.name.toLowerCase().includes(query.toLowerCase()));
  const collections = productService
    .getCollections()
    .filter((collection) => collection.name.toLowerCase().includes(query.toLowerCase()));

  return {
    products,
    categories,
    collections,
    total,
  };
}
