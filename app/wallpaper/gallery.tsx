"use client";
import { useCatalog } from "@/components/live-catalog";
import Link from "next/link";
import { useState } from "react";
import { artLink } from "./collections";
import { asset, cost, money } from "./catalog";
export default function Gallery({
  collection,
  query = "",
  hideCollectionHeading = false,
}: {
  collection?: string;
  query?: string;
  hideCollectionHeading?: boolean;
}) {
  return (
    <Filtered
      key={(collection ?? "") + ":" + query}
      collection={collection}
      q={query}
      hideCollectionHeading={hideCollectionHeading}
    />
  );
}
function Filtered({
  collection,
  q,
  hideCollectionHeading,
}: {
  collection?: string;
  q: string;
  hideCollectionHeading: boolean;
}) {
  const { designs, rates, artGroups, collections } = useCatalog();
  const [query, setQuery] = useState(q);
  const [selected, filter] = useState("");
  const active = collections.find((x) => x.slug === collection);
  const prints = active ? active.ids.map((id) => designs[id]) : designs;
  const results = prints.filter(
    (d) =>
      (!selected || d.themes.includes(selected)) &&
      (d.name + " " + d.themes.join(" "))
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      {active && !hideCollectionHeading && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">
            {active.title} · {prints.length}
          </h2>
          <Link href="/wallpaper" className="text-accent underline">
            All wall art
          </Link>
        </div>
      )}
      <input
        type="search"
        aria-label="Find artwork"
        className="w-full border rounded-xl px-4 py-3 mb-5 bg-card"
        placeholder="Search by artwork or theme…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
        {["", ...new Set(prints.flatMap((d) => d.themes))].map((tag) => (
          <button
            key={tag}
            aria-pressed={selected === tag}
            className="rounded-full border py-2 px-4 text-sm whitespace-nowrap aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            onClick={() => {
              filter(tag);
              setQuery("");
            }}
          >
            {tag || "All"}
          </button>
        ))}
      </div>
      {!results.length && <p>No matching prints. Select All to start over.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-9">
        {results.map((d, i) => (
          <Link
            key={d.id}
            prefetch={false}
            href={artLink(d.id, active?.material, designs)}
            className="group"
          >
            <div className="rounded-xl overflow-hidden">
              <img
                className="w-full aspect-[3/4] object-cover group-hover:scale-105 transition-transform duration-300"
                loading={i < 2 ? "eager" : "lazy"}
                src={asset(d.id)}
                sizes="(max-width:767px) 45vw, 290px"
                srcSet={
                  asset("small" + d.id) + " 220w, " + asset(d.id) + " 315w"
                }
                alt={d.name}
              />
            </div>
            <h2 className="font-bold mt-3">{d.name}</h2>
            <p className="text-sm text-muted-foreground">
              {d.category} · From{" "}
              {active?.material === undefined
                ? money(
                    cost(rates.indexOf(Math.min(...rates)), 0, 0, rates).print,
                  )
                : money(cost(active.material, 0, 0, rates).print)}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
