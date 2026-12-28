import Link from "next/link";
import { getProducts } from "@/lib/catalog";
import MetadataProvingGround from "@/components/homepage/MetadataProvingGround";
import LabNavigation from "@/components/lab/LabNavigation";
import MiniCartEvolution from "@/components/cart/MiniCartEvolution";

export const metadata = {
  title: "Direction 03 Metadata Lab | Dopeboy Proving Ground",
  description: "The Canonical Direction 03 Pure Monolith (3-A) Proving Ground.",
};

export default async function MetadataLabPage() {
  const products = await getProducts();

  return (
    <main className="min-h-screen bg-neutral-50/80 flex flex-col">
      {/* Unified Lab Navigation Bar */}
      <LabNavigation activeTab="metadata" />

      {/* Dedicated Proving Ground Full Viewport */}
      <div className="flex-1">
        <MetadataProvingGround initialProducts={products} />
      </div>

      {/* Proving Ground Shopping Trinity (Notification Toaster, Floating Launcher Pill, Fixed Popover Mini-Cart) */}
      <MiniCartEvolution />
    </main>
  );
}
