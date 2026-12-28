import type { Product } from "@/types/commerce";

interface ProductInfoTabsProps {
  product: Product;
}

const AVAILABILITY_LABELS: Record<Product["availability"], string> = {
  in_stock: "Available in concept catalogue",
  low_stock: "Limited in concept catalogue",
  out_of_stock: "Unavailable in concept catalogue",
  preorder: "Preorder scenario",
};

export default function ProductInfoTabs({ product }: ProductInfoTabsProps) {
  const sizes = Array.from(new Set(product.variants.map((v) => v.options?.size).filter(Boolean)));
  const colors = Array.from(new Set(product.variants.map((v) => v.options?.color).filter(Boolean)));

  const ChevronIcon = () => (
    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-neutral-400">
      <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );

  return (
    <div className="flex flex-col border-t border-neutral-100 mt-2">
      <details className="group border-b border-neutral-100" open>
        <summary className="flex cursor-pointer items-center justify-between py-4 text-[10px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 list-none [&::-webkit-details-marker]:hidden">
          Details
          <span className="transition-transform duration-300 group-open:-rotate-180">
            <ChevronIcon />
          </span>
        </summary>
        <div className="pb-5 text-xs md:text-sm leading-relaxed text-neutral-600 whitespace-pre-line">
          {product.publicDetails || product.publicDescription}
        </div>
      </details>

      <details className="group border-b border-neutral-100">
        <summary className="flex cursor-pointer items-center justify-between py-4 text-[10px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 list-none [&::-webkit-details-marker]:hidden">
          Available Options
          <span className="transition-transform duration-300 group-open:-rotate-180">
            <ChevronIcon />
          </span>
        </summary>
        <div className="pb-5">
          <dl className="grid gap-4 grid-cols-2">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Sizes</dt>
              <dd className="mt-1 text-xs font-semibold text-neutral-800">{sizes.join(", ") || "N/A"}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Colors</dt>
              <dd className="mt-1 text-xs font-semibold text-neutral-800">{colors.join(", ") || "N/A"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Availability</dt>
              <dd className="mt-1 text-xs font-semibold text-neutral-800">{AVAILABILITY_LABELS[product.availability]}</dd>
            </div>
          </dl>
        </div>
      </details>

      <details className="group border-b border-neutral-100">
        <summary className="flex cursor-pointer items-center justify-between py-4 text-[10px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 list-none [&::-webkit-details-marker]:hidden">
          Size & Fit
          <span className="transition-transform duration-300 group-open:-rotate-180">
            <ChevronIcon />
          </span>
        </summary>
        <div className="pb-5 space-y-3 text-xs md:text-sm text-neutral-600 leading-relaxed">
          <p>Sizing guidance has not yet been verified for this concept catalogue.</p>
          <p>Use the available size options as interface examples only.</p>
        </div>
      </details>

      <details className="group border-b border-neutral-100">
        <summary className="flex cursor-pointer items-center justify-between py-4 text-[10px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 list-none [&::-webkit-details-marker]:hidden">
          Shipping & Returns
          <span className="transition-transform duration-300 group-open:-rotate-180">
            <ChevronIcon />
          </span>
        </summary>
        <div className="pb-5 space-y-3 text-xs md:text-sm text-neutral-600 leading-relaxed">
          <p>Fulfilment, delivery, returns, and refunds are not active in this local beta.</p>
          <p className="text-neutral-500 text-[10px] md:text-xs pt-1">These terms require separate implementation and verification before launch.</p>
        </div>
      </details>
    </div>
  );
}
