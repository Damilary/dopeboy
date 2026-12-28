import type { Product, ProductCategory } from "@/types/commerce";

export const SHOP_SORTS = ["featured", "price-asc", "price-desc", "newest"] as const;

export type ShopSort = (typeof SHOP_SORTS)[number];

export const DEFAULT_SHOP_SORT: ShopSort = "featured";

export function parseShopSort(value: string | null | undefined): ShopSort {
  return SHOP_SORTS.includes(value as ShopSort)
    ? (value as ShopSort)
    : DEFAULT_SHOP_SORT;
}

export function parseCategorySlug(
  value: string | null | undefined,
  categories: ProductCategory[],
): string | null {
  if (!value) return null;
  return categories.some((category) => category.slug === value) ? value : null;
}

export function filterProductsByCategory(
  products: Product[],
  categorySlug: string | null,
): Product[] {
  if (!categorySlug) return [...products];
  return products.filter((product) => product.category === categorySlug);
}

export function sortProducts(products: Product[], sort: ShopSort): Product[] {
  const indexed = products.map((product, index) => ({ product, index }));

  indexed.sort((left, right) => {
    let comparison = 0;

    switch (sort) {
      case "price-asc":
        comparison = left.product.retailPrice - right.product.retailPrice;
        break;
      case "price-desc":
        comparison = right.product.retailPrice - left.product.retailPrice;
        break;
      case "newest":
        comparison = Number(Boolean(right.product.newArrival)) - Number(Boolean(left.product.newArrival));
        break;
      case "featured":
      default:
        comparison = Number(Boolean(right.product.featured)) - Number(Boolean(left.product.featured));
        break;
    }

    return comparison || left.index - right.index;
  });

  return indexed.map(({ product }) => product);
}
