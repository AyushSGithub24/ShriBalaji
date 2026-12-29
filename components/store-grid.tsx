"use client";
import { useListings } from "./live-catalog";
import { useState } from "react";
import type { Feature } from "@/lib/features";
import Features from "./features";
import Link from "next/link";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import type { Listing } from "@/lib/store";
export default function StoreGrid({
  list: original,
  groups,
  section = "",
  features,
  collection,
  heading,
  id,
}: {
  list: Listing[];
  groups: Record<string, string>;
  section?: string;
  features?: Feature[];
  collection?: Feature;
  heading?: string;
  id?: string;
}) {
  const catalogue = useListings(original);
  const list = collection
    ? collection.items.flatMap((s) => catalogue.filter((p) => p.slug === s))
    : catalogue;
  const [selected, setSelected] = useState(section);
  const [sort, setSort] = useState("Featured");
  const Title = heading ? "h2" : "h1";
  const shown = list.filter((p) => !selected || p.section === selected);
  if (sort !== "Featured")
    shown.sort(
      (a, b) => a.name.localeCompare(b.name) * (sort === "A–Z" ? 1 : -1),
    );
  return (
    <section className="shop-index" id={id}>
      {features && !selected && <Features features={features} list={list} />}
      <div className="index-title">
        <Title>
          {collection?.title || groups[selected] || heading || "Shop all"}{" "}
          <sup>{shown.length}</sup>
        </Title>
        <label>
          <SlidersHorizontal size={16} />
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {["Featured", "A–Z", "Z–A"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      {collection ? (
        <Link className="inline-block mb-6 underline" href="/shop">
          ← All products
        </Link>
      ) : (
        Object.keys(groups).length > 0 && (
          <div className="index-tabs">
            {["", ...Object.keys(groups)].map((g) =>
              section ? (
                <Link
                  key={g}
                  aria-current={section === g ? "page" : undefined}
                  href={
                    g === ""
                      ? "/shop"
                      : g === "prints"
                        ? "/wallpaper"
                        : "/category/" + g
                  }
                >
                  {groups[g] || "All products"}
                </Link>
              ) : (
                <button
                  key={g}
                  aria-pressed={selected === g}
                  onClick={() => setSelected(g)}
                >
                  {groups[g] || "All products"}
                </button>
              ),
            )}
          </div>
        )
      )}
      <div className="stock">
        {shown.map((p, i) => (
          <Link href={p.href} prefetch={false} key={p.href}>
            <div
              className={
                "stock-photo " + (p.section === "prints" ? "print-shot" : "")
              }
            >
              <img
                width="420"
                height="420"
                src={p.image}
                alt={p.name}
                loading={i < 4 ? "eager" : "lazy"}
              />
            </div>
            <div className="caption">
              <div>
                <h2>{p.name}</h2>
                <span>{p.line}</span>
              </div>
              <ArrowUpRight size={19} />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
