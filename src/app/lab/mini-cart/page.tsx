import { getProducts } from "@/lib/catalog";
import { getActiveAnnouncements } from "@/data/site-announcements";
import MiniCartProvingGround from "@/components/cart/MiniCartProvingGround";

export const metadata = {
  title: "Shopping Trinity | Dopeboy Lab",
  description:
    "Interactive laboratory viewport for evaluating the Mini-Cart, Toast notifications, and floating launcher.",
};

export default async function MiniCartLabPage() {
  const products = await getProducts();
  const announcements = getActiveAnnouncements();

  return <MiniCartProvingGround initialProducts={products} announcements={announcements} />;
}
