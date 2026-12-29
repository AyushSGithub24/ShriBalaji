import StoreGrid from "@/components/store-grid";
import { catalogue } from "@/lib/stock";
import { sections, shop } from "@/lib/store";

export const metadata = { title: "All products | Princorr" };

export default async function ShopPage() {
  return <StoreGrid list={await catalogue(shop)} groups={sections} />;
}
