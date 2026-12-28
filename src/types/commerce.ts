export type ProductAvailability = "in_stock" | "low_stock" | "out_of_stock" | "preorder";

export interface ProductImage {
  id: string;
  url: string;
  altText: string;
  width?: number;
  height?: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  price?: number; // Override base retail price if different
  availability: ProductAvailability;
  options: {
    size?: string;
    color?: string;
    style?: string;
  };
}

export interface VendorMetadata {
  vendorId?: string;
  vendorCost?: number;
  sourceReference?: string;
  margin?: number;
  ingestionStatus?: string;
}

export interface ProductCategory {
  id: string;
  slug: string;
  name: string;
  description?: string;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description?: string;
  featuredImage?: ProductImage;
}

export interface Product {
  id: string;
  slug: string;

  publicName: string;
  publicDescription: string;
  publicDetails?: string;

  category: string;
  collections: string[];

  images: ProductImage[];
  variants: ProductVariant[];

  retailPrice: number;
  compareAtPrice?: number;
  currency: "NGN";

  availability: ProductAvailability;

  tags: string[];

  featured?: boolean;
  newArrival?: boolean;
  bestseller?: boolean;

  internal?: VendorMetadata; // Must never be exposed to the client UI
}

export type PublicProduct = Omit<Product, "internal">;

export interface Price {
  amount: number;
  currencyCode: "NGN";
}

export interface Promotion {
  id: string;
  code: string;
  description: string;
  discountPercentage?: number;
  discountAmount?: number;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  product: Product;
  variant: ProductVariant;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  currency: "NGN";
}

export interface Customer {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  items: CartItem[];
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
}

export interface FilterOption {
  id: string;
  label: string;
  value: string;
}

export interface SearchResult {
  products: Product[];
  categories: ProductCategory[];
  collections: Collection[];
  total: number;
}
