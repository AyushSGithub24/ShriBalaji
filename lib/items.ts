import type { RateCard } from "./print-rates";
export type Tier = { min: number; percent: number };
export type Goods = {
  slug: string;
  name: string;
  section: string;
  description: string;
  image: string;
  kind: RateCard["kind"] | "award" | "standard";
  price: number;
  material: string;
  card?: RateCard;
  tiers: Tier[];
  pack: number;
  filters: { label: string; options: string[] }[];
};
export function linkFor(p: Goods) {
  return (p.kind === "award" ? "/awards/" : "/product/") + p.slug;
}
export function label(p: Goods) {
  if (!p.card)
    return p.price ? p.material + " · ₹" + p.price : "Custom specification";
  const { minimum, stock, finish, basis } = p.card;
  return (
    "From ₹" +
    Math.max(
      basis === "area" ? 0 : minimum,
      Math.round(
        Math.min(...Object.values(stock)) + Math.min(...Object.values(finish)),
      ),
    ) +
    (basis === "area"
      ? "/sq ft" + (minimum ? " · ₹" + minimum + " min" : "")
      : basis === "pack"
        ? " / " + p.pack + " cards"
        : " each")
  );
}
export const stages = ["Pending", "Printed", "Shipped", "Delivered"] as const;

export function customerOrderStatus(status: string) {
  return status === "Pending" ? "Order confirmed" : status;
}

export type Order = {
  customerAccountId?: string;
  attribution?: import("./analytics-shared").Attribution;
  payment?: {
    mode: "test" | "live";
    amount: number;
    orderId?: string;
    paymentId?: string;
    paidAt?: string;
  };
  shipment?: import("./shipping").Shipment;
  id: string;
  created: string;
  status: (typeof stages)[number];
  history: { status: string; at: string }[];
  customer: Record<string, string>;
  method: string;
  items: {
    name: string;
    description: string;
    copies: number;
    quantity: number;
    amount: number;
    files: string[];
    fileKeys?: string[];
    selection: Record<string, unknown>;
  }[];
  bill: {
    subtotal: number;
    discount: number;
    code: string;
    bulk: number;
    total: number;
  };
};
