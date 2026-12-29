"use client";
import { useState } from "react";
import { addItem } from "./shop-bag";
import type { Goods } from "@/lib/items";
import { money } from "@/app/wallpaper/catalog";
import ProductGuide from "./product-guide";
import { BulkNote } from "./bulk-note";
export default function Standard({ p }: { p: Goods }) {
  const [qty, set] = useState(1);
  return (
    <div className="commerce">
      <div className="split">
        <img
          className="rounded-2xl w-full max-h-[600px] object-contain"
          src={p.image}
          alt={p.name}
        />
        <form
          className="sheet"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              file = f.get("design");
            addItem(
              {
                image: p.image,
                description: [
                  p.name,
                  p.material,
                  ...p.filters.map((x, i) => x.label + " · " + f.get("f" + i)),
                  String(f.get("note")),
                ]
                  .filter(Boolean)
                  .join(" · "),
                selection: { item: p.slug, qty },
                amount: qty * p.price,
              },
              file instanceof File && file.size ? [file] : [],
            );
          }}
        >
          <h2>{p.name}</h2>
          <BulkNote tiers={p.tiers} />
          <p>{p.description}</p>
          <strong>
            {money(p.price)} each · {p.material}
          </strong>
          {p.filters.map((x, i) => (
            <label key={i} className="block mt-4">
              {x.label}
              <select name={"f" + i} required>
                {x.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
          <label className="block mt-4">
            Upload your design
            <input
              type="file"
              name="design"
              accept=".jpg,.png,.jpeg,.webp,.pdf"
            />
          </label>
          <label>
            Personalisation
            <input name="note" maxLength={500} />
          </label>
          <label>
            Quantity
            <input
              type="number"
              min={1}
              max={999}
              required
              value={qty || ""}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <button className="buy">Add to bag · {money(qty * p.price)}</button>
          <ProductGuide
            description={p.description || p.name}
            active={p.material}
            options={[p.material]}
          />
        </form>
      </div>
    </div>
  );
}
