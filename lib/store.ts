import { rates, awards, packSize } from "@/lib/print-rates";
function listing(slug: string) {
  const r = rates[slug];
  if (!r) return "Custom specification";
  const base = Math.min(...Object.values(r.stock));
  return (
    "From ₹" +
    base +
    (r.basis === "area"
      ? "/sq ft"
      : r.basis === "pack"
        ? " / " + packSize + " cards"
        : " each")
  );
}
import { getAllProducts } from "./products";
import { designs, asset } from "@/app/wallpaper/catalog";
export const awardStyles = [
  { slug: "crystal-star", name: "Crystal Star", material: "Clear crystal" },
  { slug: "walnut-honour", name: "Walnut Honour", material: "Wood & gold" },
  { slug: "blue-orbit", name: "Blue Orbit", material: "Blue glass" },
];
export const sections: Record<string, string> = {
  prints: "Wall art",
  "recognition-events": "Awards & events",
  "corporate-stationery": "Stationery",
  "outdoor-signage": "Signage",
  "premium-acrylic": "Acrylic",
  "interior-decor": "Décor",
};
export const merchandise = [
  ...designs.map((d) => ({
    section: "prints",
    name: d.name,
    slug: d.slug,
    href: "/wallpaper/" + d.slug,
    image: asset(d.id),
    line: d.category + " · From ₹149",
  })),
  ...awardStyles.map((d) => ({
    section: "recognition-events",
    name: d.name,
    slug: d.slug,
    href: "/awards/" + d.slug,
    image: asset(d.slug),
    line: d.material + " · ₹" + awards[d.slug],
  })),
  ...getAllProducts().map((p) => ({
    section: p.categorySlug,
    name: p.name,
    slug: p.slug,
    href: "/product/" + p.slug,
    image: asset(p.slug),
    line: listing(p.slug),
  })),
];
export type Listing = (typeof merchandise)[number];
const front = [
  "sunset-ronin",
  "walnut-honour",
  "visiting-cards",
  "alpine-drive",
  "blue-orbit",
  "signboards",
  "divine-melody",
  "certificates",
  "crystal-star",
  "under-one-sky",
  "flex-banners",
  "beyond-the-boundary",
];
const rank = (s: string) =>
  front.includes(s) ? front.indexOf(s) : front.length;
export const shop = [...merchandise].sort(
  (a, b) => rank(a.slug) - rank(b.slug),
);
