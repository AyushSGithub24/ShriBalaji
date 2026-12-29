// Illustrative INR rates. Replace these and check all combinations before selling.
export type RateCard = {
  kind: "certificate" | "cards" | "banner" | "sign";
  basis: "piece" | "pack" | "area";
  stock: Record<string, number>;
  finish: Record<string, number>;
  minimum: number;
  width: number;
  height: number;
};
import priceList from "./price-list.json";
export const awards: Record<string, number> = priceList.awards;
export const rates: Record<string, RateCard> = priceList.rates as Record<
  string,
  RateCard
>;
export const packSize = priceList.packSize;
export const paperSizes: Record<string, number[]> = {
  A4: [11.69, 8.27, 1],
  A3: [16.54, 11.69, 2],
  Letter: [11, 8.5, 1],
};
export type Selection = {
  slug: string;
  stock: string;
  finish: string;
  width: number;
  height: number;
  qty: number;
  paper: string;
};
export function calculate(v: Selection, ratesBySlug = rates) {
  const r = ratesBySlug[v.slug];
  if (
    !Object.hasOwn(ratesBySlug, v.slug) ||
    !Object.hasOwn(r.stock, v.stock) ||
    !Object.hasOwn(r.finish, v.finish) ||
    !Number.isInteger(v.qty) ||
    v.qty < 1 ||
    v.qty > 999
  )
    throw Error("Check the print options and quantity.");
  const paper = paperSizes[v.paper];
  if (r.kind === "certificate" && !Object.hasOwn(paperSizes, v.paper))
    throw Error("Select a paper size.");
  const [width, height, factor] =
    r.kind === "certificate"
      ? paper
      : r.basis === "pack"
        ? [r.width, r.height, 1]
        : [v.width, v.height, 1];
  if (![width, height].every((n) => Number.isFinite(n) && n >= 1 && n <= 480))
    throw Error("Enter dimensions from 1 to 480 inches.");
  const area = (width * height) / 144,
    rate = r.stock[v.stock] + r.finish[v.finish];
  const unit = Math.max(
    r.minimum,
    Math.round(rate * (r.basis === "area" ? area : factor)),
  );
  return { area, rate, width, height, unit, amount: unit * v.qty };
}
