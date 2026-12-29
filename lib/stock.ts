import { awards, rates, packSize } from "./print-rates";
import { awardStyles, sections } from "./store";
import { getAllProducts } from "./products";
import type { Goods } from "./items";
import { asset } from "@/app/wallpaper/catalog";
import { read, save, file, folder, storefrontInventory } from "./inventory";
import { cloudEnabled, uploadObject } from "./cloud-store";
import { randomUUID } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";
import { z } from "zod";
export async function stock(
  data?: Awaited<ReturnType<typeof read>>,
): Promise<Goods[]> {
  data ??= await storefrontInventory();
  const base: Goods[] = [
    ...awardStyles.map((a) => ({
      ...a,
      kind: "award" as const,
      section: "recognition-events",
      description:
        "Personalise your " +
        a.material.toLowerCase() +
        " award with a name, title and date.",
      price: awards[a.slug],
      pack: 1,
      image: asset(a.slug),
      filters: [],
      tiers: [],
    })),
    ...getAllProducts().map((p) => ({
      slug: p.slug,
      name: p.name,
      section: p.categorySlug,
      description: p.description,
      image: asset(p.slug),
      kind: rates[p.slug]?.kind || "standard",
      price: 0,
      material: "Standard",
      card: rates[p.slug],
      pack: packSize,
      filters: p.filters,
      tiers: [],
    })),
  ];
  return [
    ...(data.goods || []),
    ...base.filter((p) => !data.goods?.some((g) => g.slug === p.slug)),
  ];
}
const text = z.string().trim().min(1).max(100),
  amount = z.number().finite().min(0).max(1000000);
const choices = z
  .record(
    text.refine((k) => !["prototype", "constructor", "__proto__"].includes(k)),
    amount,
  )
  .refine((o) => Object.keys(o).length > 0 && Object.keys(o).length <= 50);
const kind = z.enum(["sign", "banner", "cards", "certificate"]);
const dimensions = z.number().min(1).max(480);
const schema = z.object({
  slug: z.string().max(60),
  name: text,
  section: text.refine((s) => s !== "prints" && Object.hasOwn(sections, s)),
  description: z.string().trim().max(4000),
  material: text,
  kind: z.union([kind, z.literal("standard"), z.literal("award")]),
  price: amount,
  pack: z.number().int().min(1).max(100000),
  filters: z
    .array(z.object({ label: text, options: z.array(text).min(1).max(100) }))
    .max(35),
  card: z
    .object({
      kind,
      basis: z.enum(["piece", "pack", "area"]),
      width: dimensions,
      height: dimensions,
      minimum: amount,
      stock: choices,
      finish: choices,
    })
    .optional(),
  tiers: z
    .array(
      z.object({
        min: z.number().int().min(2).max(999999),
        percent: z.number().int().min(1).max(90),
      }),
    )
    .max(24),
});
export async function putProduct(form: FormData) {
  const p = schema.parse(JSON.parse(String(form.get("product")))),
    image = form.get("image");
  const existing = (await stock()).find((x) => x.slug === p.slug);
  if (p.slug && (!existing || existing.kind !== p.kind)) throw Error();
  if (!p.slug)
    p.slug =
      (p.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 40) || "item") +
      "-" +
      randomUUID().slice(0, 8);
  if (p.kind === "standard" || p.kind === "award") {
    delete p.card;
    if (!p.price && (!existing || existing.price))
      return "Enter a selling price.";
  } else if (
    !p.card ||
    p.kind !== p.card.kind ||
    p.card.basis !==
      (p.kind === "certificate"
        ? "piece"
        : p.kind === "cards"
          ? "pack"
          : "area") ||
    Object.values(p.card.stock).some((v) => v < 1)
  )
    return "Enter positive material prices.";
  p.tiers.sort((a, b) => a.min - b.min);
  if (
    p.tiers.some(
      (t, i) =>
        i > 0 &&
        (t.min <= p.tiers[i - 1].min || t.percent <= p.tiers[i - 1].percent),
    )
  )
    return "Use increasing quantities and percentages.";
  let url = existing?.image;
  if (image instanceof File && image.size) {
    const pic = sharp(Buffer.from(await image.arrayBuffer()), {
      limitInputPixels: 50000000,
    });
    if (!["png", "jpeg", "webp"].includes((await pic.metadata()).format || ""))
      throw Error();
    const name = randomUUID() + ".webp";
    const bytes = await pic
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer();
    if (cloudEnabled()) await uploadObject("catalogue/" + name, bytes);
    else {
      mkdirSync(folder, { recursive: true });
      writeFileSync(file(name), bytes);
    }
    url = "/api/catalog-photo/" + name;
  }
  if (!url) return "Select a product image.";
  const data = await read();
  if (data.version !== Number(form.get("version")))
    return "Refresh the admin panel before saving.";
  await save({
    ...data,
    goods: [
      { ...p, image: url },
      ...(data.goods || []).filter((g) => g.slug !== p.slug),
    ],
  });
}
import { linkFor, label } from "./items";
import type { Listing } from "./store";
export async function catalogue(list: Listing[]) {
  const all = await stock();
  const render = (p: Goods) => ({
    slug: p.slug,
    name: p.name,
    section: p.section,
    href: linkFor(p),
    image: p.image,
    line: label(p),
  });
  return [
    ...all.filter((g) => !list.some((p) => p.slug === g.slug)).map(render),
    ...list.map((p) => {
      const found = all.find((g) => g.slug === p.slug);
      return found ? render(found) : p;
    }),
  ];
}
