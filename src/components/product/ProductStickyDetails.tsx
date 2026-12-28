import ProductForm from "@/components/product/ProductForm";
import type { Product } from "@/types/commerce";

interface ProductStickyDetailsProps {
  product: Product;
}

export default function ProductStickyDetails({ product }: ProductStickyDetailsProps) {
  return (
    <div className="flex flex-col gap-5 bg-white border border-neutral-200/60 rounded-2xl p-5 md:p-6 shadow-sm">
      <header className="flex flex-col gap-2">
        {product.newArrival && (
          <span className="text-[10px] font-black tracking-widest text-neutral-400 uppercase leading-none">
            New Concept
          </span>
        )}
        <h1 className="text-2xl font-bold tracking-tight uppercase leading-[1.1] text-neutral-900">
          {product.publicName}
        </h1>

        <div className="flex flex-wrap items-center gap-3 mt-1 border-b border-neutral-100 pb-4">
          <span className="text-xl font-black tracking-tighter text-neutral-900 leading-none">
            ₦{product.retailPrice.toLocaleString("en-NG")}
          </span>
        </div>
      </header>

      <div className="pt-1">
        <ProductForm product={product} />
      </div>

      {/* Catalogue and checkout truth boundary */}
      <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-neutral-100 text-[9px] font-mono text-neutral-400 uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
          <span>Concept catalogue availability</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
          <span>Checkout remains a local simulation</span>
        </div>
      </div>
    </div>
  );
}
