import { notFound } from "next/navigation";
import { storefrontInventory } from "@/lib/inventory";
import { catalogue } from "@/lib/stock";
import { shop, sections } from "@/lib/store";
import { presets } from "@/lib/features";
import StoreGrid from "@/components/store-grid";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const f = ((await storefrontInventory()).features ?? presets).find(
    (f) => f.active && f.id === id,
  );
  if (!f) notFound();
  return (
    <StoreGrid list={await catalogue(shop)} groups={sections} collection={f} />
  );
}
