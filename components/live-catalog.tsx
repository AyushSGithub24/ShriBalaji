"use client";
import { createContext, useContext, useMemo } from "react";
import {
  asset,
  cost,
  designs as builtins,
  money,
} from "@/app/wallpaper/catalog";
import { artGroups as groups } from "@/app/wallpaper/collections";
import type { live } from "@/lib/inventory";
import type { Listing } from "@/lib/store";
type Data = Awaited<ReturnType<typeof live>>;
const Context = createContext<Data | null>(null);
export function LiveCatalog({
  value,
  children,
}: {
  value: Data;
  children: React.ReactNode;
}) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCatalog() {
  const value = useContext(Context)!;
  return useMemo(() => {
    const added = value.designs.slice(builtins.length).reverse();
    const original = value.designs.slice(0, builtins.length);
    const artGroups = groups.map((group) => ({
      ...group,
      groups: group.groups.map((g) => ({
        ...g,
        ids: [
          ...added
            .filter((d) => g.material !== undefined || d.tags.includes(g.slug))
            .map((d) => d.id),
          ...g.ids.filter(
            (i) =>
              g.material !== undefined || original[i].tags.includes(g.slug),
          ),
          ...original
            .filter((d) => !g.ids.includes(d.id) && d.tags.includes(g.slug))
            .map((d) => d.id),
        ],
      })),
    }));
    return {
      ...value,
      artGroups,
      collections: artGroups.flatMap((g) => g.groups),
    };
  }, [value]);
}
export function useListings(list: Listing[]) {
  const { designs, rates } = useCatalog();
  if (!list.some((p) => p.section === "prints")) return list;
  const line = (theme: string) =>
    theme +
    " · From " +
    money(cost(rates.indexOf(Math.min(...rates)), 0, 0, rates).print);
  return [
    ...designs
      .slice(builtins.length)
      .reverse()
      .map((d) => ({
        name: d.name,
        slug: d.slug,
        section: "prints",
        href: "/wallpaper/" + d.slug,
        image: asset(d.id),
        line: line(d.themes.join(" · ")),
      })),
    ...list.map((p) => {
      const d =
        p.section === "prints" ? designs.find((x) => x.slug === p.slug) : null;
      return d ? { ...p, name: d.name, line: line(d.category) } : p;
    }),
  ];
}
