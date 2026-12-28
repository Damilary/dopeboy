import { ProductRepository, type ProductFilters } from "../db/repositories/product.repository";
import type { PublicProduct, ProductCategory, Collection, Product } from "@/types/commerce";

export function sanitizeProductForPublic(product: Record<string, unknown> | Product): PublicProduct {
  if (!product) return product as unknown as PublicProduct;
  const productCopy = { ...product } as Record<string, unknown>;
  delete productCopy.internal;
  delete productCopy.vendor_id;
  delete productCopy.vendor_cost;
  delete productCopy.source_reference;
  delete productCopy.margin;
  delete productCopy.ingestion_status;
  return productCopy as unknown as PublicProduct;
}

export function sanitizeProductsForPublic(products: (Record<string, unknown> | Product)[]): PublicProduct[] {
  return products.map(sanitizeProductForPublic);
}

export class ProductService {
  private repo = new ProductRepository();

  public getProducts(filters: ProductFilters = {}) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.max(1, Math.min(100, filters.limit || 12));

    const { products, total } = this.repo.findAll({
      ...filters,
      page,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      products: sanitizeProductsForPublic(products),
      total,
      page,
      limit,
      totalPages,
    };
  }

  public getProductBySlug(slug: string): PublicProduct | null {
    const product = this.repo.findBySlug(slug);
    if (!product) return null;
    return sanitizeProductForPublic(product);
  }

  public getProductById(id: string): PublicProduct | null {
    const product = this.repo.findById(id);
    if (!product) return null;
    return sanitizeProductForPublic(product);
  }

  public getCategories(): (ProductCategory & { productCount: number })[] {
    return this.repo.findAllCategories();
  }

  public getCollections(): (Collection & { productCount: number })[] {
    return this.repo.findAllCollections();
  }
}
