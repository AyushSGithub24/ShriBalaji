import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import path from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { defaults, designs } from "@/app/wallpaper/catalog";
import { artGroups } from "@/app/wallpaper/collections";
import { cloudEnabled, sql } from "./cloud-store";
import { cache } from "react";
export const folder =
  process.env.PRINCORR_STORAGE ||
  path.join(/* turbopackIgnore: true */ process.cwd(), ".princorr");
const db = path.join(folder, "store.json");
export const file = (name: string) =>
  path.join(/* turbopackIgnore: true */ folder, name);
type Settings = {
  rates: number[];
  coupons: { code: string; percent: number }[];
  tiers: { min: number; percent: number }[];
};
type Inventory = Settings & {
  palette?: string;
  features?: import("./features").Feature[];
  featuredPrints?: import("./featured-prints").FeaturedPrintSettings;
  artEdits?: Record<
    string,
    { name: string; description: string; tags: string[] }
  >;
  goods?: import("./items").Goods[];
  version: number;
  uploads: {
    name: string;
    slug: string;
    tags: string[];
    assetPrefix?: string;
  }[];
};
export async function read(): Promise<Inventory> {
  if (cloudEnabled()) {
    const [row] = await sql()`SELECT body FROM princorr_inventory WHERE id = 1`;
    if (!row)
      throw Error("Run the Princorr migration before enabling cloud storage.");
    return row.body as Inventory;
  }
  return existsSync(db)
    ? JSON.parse(readFileSync(db, "utf8"))
    : defaultInventory();
}
function defaultInventory(): Inventory {
  return {
    version: 0,
    uploads: [],
    rates: defaults,
    coupons: [{ code: "PRINCORR10", percent: 10 }],
    tiers: [
      { min: 3, percent: 10 },
      { min: 5, percent: 15 },
      { min: 10, percent: 20 },
    ],
  };
}
export const storefrontInventory = cache(read);
export async function live(data = storefrontInventory()) {
  const { uploads, rates, artEdits } = await data;
  return {
    rates,
    designs: [
      ...designs.map((d) => ({
        ...d,
        themes: [d.category],
        tags: artGroups.flatMap((g) =>
          g.groups
            .filter((x) => x.material === undefined && x.ids.includes(d.id))
            .map((x) => x.slug),
        ),
      })),
      ...uploads.map((d, i) => {
        const themes = artGroups[0].groups
          .filter((g) => d.tags.includes(g.slug))
          .map((g) => g.title);
        return {
          ...d,
          themes,
          category: themes.join(" · "),
          id: i + designs.length,
        };
      }),
    ].map((d) => {
      const override = artEdits?.[d.slug];
      const themes = override
        ? artGroups[0].groups
            .filter((g) => override.tags.includes(g.slug))
            .map((g) => g.title)
        : d.themes;
      return {
        ...d,
        ...override,
        description: override?.description || "",
        themes,
        category: themes.join(" · "),
      };
    }),
  };
}
export async function save(data: Inventory) {
  if (cloudEnabled()) {
    const next = { ...data, version: data.version + 1 };
    const result =
      await sql()`UPDATE princorr_inventory SET version = ${next.version}, body = ${JSON.stringify(next)}::jsonb WHERE id = 1 AND version = ${data.version} RETURNING id`;
    if (!result.length)
      throw Error("Catalogue changed. Refresh and try again.");
    return;
  }
  mkdirSync(folder, { recursive: true });
  const tmp = db + randomUUID();
  writeFileSync(tmp, JSON.stringify({ ...data, version: data.version + 1 }), {
    mode: 0o600,
  });
  renameSync(tmp, db);
}
export function secret() {
  return (
    process.env.PRINCORR_ADMIN_KEY ||
    (!cloudEnabled() && existsSync(file("owner.key"))
      ? readFileSync(file("owner.key"), "utf8").trim()
      : "")
  );
}
export function digest(value: string) {
  return createHash("sha256").update(value).digest();
}
