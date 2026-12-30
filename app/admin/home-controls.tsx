"use client";
import { useState } from "react";
import { useListings } from "@/components/live-catalog";
import { shop } from "@/lib/store";
import { presets, type Feature } from "@/lib/features";
import { deviceId } from "@/components/device-files";
import type { read } from "@/lib/inventory";
import { ArrowUp, Plus } from "lucide-react";
import FeaturedPrintsSettings from "./featured-prints";
export default function HomeControls({
  data,
  busy,
  run,
}: {
  data: Awaited<ReturnType<typeof read>>;
  busy: boolean;
  run: (a: string, b: BodyInit) => Promise<void>;
}) {
  const list = useListings(shop);
  const [all, set] = useState(data.features ?? presets),
    [palette, change] = useState(data.palette || "indigo"),
    [id, pick] = useState(all[0]?.id || ""),
    [query, search] = useState("");
  const f = all.find((f) => f.id === id);
  function update(p: Partial<Feature>) {
    set(all.map((a) => (a.id === id ? { ...a, ...p } : a)));
  }
  return (
    <div className="ops">
      <div className="sheet">
        <div className="spread">
          <h2>Storefront</h2>
          <a href="/" target="_blank">
            View homepage ↗
          </a>
        </div>
        <label>
          Brand colour
          <select value={palette} onChange={(e) => change(e.target.value)}>
            {["indigo", "clay", "forest"].map((t) => (
              <option key={t} value={t}>
                {t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <p>
          Customers can switch between light and dark. Only the store owner sets
          the brand colour.
        </p>
      </div>
      <FeaturedPrintsSettings
        saved={data.featuredPrints}
        version={data.version}
        busy={busy}
        run={run}
      />
      <div className="ops-grid">
        <div className="sheet">
          <div className="spread">
            <h2>Promotions</h2>
            <button
              className="new-product"
              disabled={all.length >= 12}
              onClick={() => {
                const key = deviceId();
                set([
                  ...all,
                  {
                    id: key,
                    title: "New collection",
                    label: "Featured",
                    active: false,
                    items: [],
                  },
                ]);
                pick(key);
                search("");
              }}
            >
              <Plus size={14} />
              Add
            </button>
          </div>
          <div className="records">
            {all.map((a) => (
              <button
                key={a.id}
                aria-pressed={id === a.id}
                onClick={() => {
                  pick(a.id);
                  search("");
                }}
              >
                <b>{a.title}</b>
                <small>
                  {a.active ? "Visible" : "Hidden"} · {a.items.length} products
                </small>
              </button>
            ))}
          </div>
          <small>
            The first visible promotion opens by default. Hide all to show
            products only.
          </small>
        </div>
        {f && (
          <div className="sheet">
            <div className="spread">
              <label>
                <input
                  type="checkbox"
                  checked={f.active}
                  onChange={(e) => update({ active: e.target.checked })}
                />
                Show on homepage
              </label>
              <button
                className="inline-flex"
                onClick={() => set([f, ...all.filter((a) => a !== f)])}
              >
                <ArrowUp size={16} />
                Move first
              </button>
            </div>
            <div className="fields">
              <label>
                Collection title
                <input
                  value={f.title}
                  maxLength={45}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <label>
                Short label
                <input
                  value={f.label}
                  maxLength={35}
                  onChange={(e) => update({ label: e.target.value })}
                />
              </label>
            </div>
            <h3>Featured products · {f.items.length}</h3>
            <small>
              The first three selected images appear on the banner. Set any
              price discounts separately.
            </small>
            <div className="picked">
              {f.items.map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    update({ items: f.items.filter((x) => x !== s) })
                  }
                >
                  {list.find((p) => p.slug === s)?.name || s} ×
                </button>
              ))}
            </div>
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search all products"
            />
            <div className="records" style={{ maxHeight: 260 }}>
              {list
                .filter((p) =>
                  (p.name + " " + p.line)
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((p) => (
                  <button
                    key={p.href}
                    aria-pressed={f.items.includes(p.slug)}
                    onClick={() =>
                      update({
                        items: f.items.includes(p.slug)
                          ? f.items.filter((x) => x !== p.slug)
                          : [...f.items, p.slug],
                      })
                    }
                  >
                    <img loading="lazy" alt="" src={p.image} />
                    {p.name}
                    <small>{p.line}</small>
                  </button>
                ))}
            </div>
            <button
              className="mt-4 underline"
              onClick={() => {
                if (
                  confirm(
                    "Remove this collection? Products will stay in your shop.",
                  )
                ) {
                  const rest = all.filter((a) => a !== f);
                  set(rest);
                  pick(rest[0]?.id || "");
                }
              }}
            >
              Remove collection
            </button>
          </div>
        )}
      </div>
      {all.some(
        (a) =>
          !a.title.trim() || !a.label.trim() || (a.active && !a.items.length),
      ) ? (
        <p role="alert">
          Give each collection a title and label, and choose products for every
          visible collection.
        </p>
      ) : (
        <button
          className="buy"
          disabled={busy}
          onClick={() =>
            run(
              "home",
              JSON.stringify({ palette, features: all, version: data.version }),
            )
          }
        >
          Save storefront
        </button>
      )}
    </div>
  );
}
