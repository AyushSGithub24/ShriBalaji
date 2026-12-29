"use client";
import ProductGuide from "@/components/product-guide";
import { BulkNote } from "@/components/bulk-note";
import { useState } from "react";
import { awards } from "@/lib/print-rates";
import { money } from "@/app/wallpaper/catalog";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { addItem } from "@/components/shop-bag";
import "./awards.css";
export default function Engraver({
  styles,
  initial,
}: {
  styles: import("@/lib/items").Goods[];
  initial: number;
}) {
  const [design, attach] = useState<File>();
  const [index, choose] = useState(initial),
    [recipient, name] = useState(""),
    [title, inscribe] = useState("Award of Excellence"),
    [note, update] = useState(""),
    [qty, quantity] = useState(1);
  const style = styles[index];
  return (
    <div className="award-shop">
      <Link href="/category/recognition-events">← All awards & events</Link>
      <div className="award-layout">
        <div
          className={
            "award-proof proof" +
            ["crystal-star", "walnut-honour", "blue-orbit"].indexOf(style.slug)
          }
        >
          <img src={style.image} alt={style.name} />
          <div className="engraving">
            <strong>{title}</strong>
            <span>Presented to</span>
            <b>{recipient.trim() || "Your Name"}</b>
            <i />
            {note && <span>{note}</span>}
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (recipient.trim() && title.trim())
              addItem(
                {
                  description: [
                    qty + " × " + style.name,
                    title.trim(),
                    "Recipient: " + recipient.trim(),
                    note.trim(),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  amount: style.price * qty,
                  image: style.image,
                  selection: { award: style.slug, qty },
                },
                design ? [design] : [],
              );
          }}
        >
          <span className="eyebrow">Personalised awards</span>
          <h1>{style.name}</h1>
          <p>{style.description}</p>
          <BulkNote tiers={style.tiers} />
          <label>
            Logo or design (optional)
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={(e) => attach(e.target.files?.[0])}
            />
          </label>
          <div className="award-choices">
            {styles.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                aria-pressed={i === index}
                onClick={() => {
                  choose(i);
                  history.replaceState(null, "", "/awards/" + s.slug);
                  document.title = s.name + " | Princorr";
                }}
              >
                <img alt="" src={s.image} />
                {s.material}
              </button>
            ))}
          </div>
          <label>
            Recipient’s name
            <input
              required
              maxLength={36}
              value={recipient}
              onChange={(e) => name(e.target.value)}
              placeholder="Enter the name to engrave"
            />
          </label>
          <label>
            Award title
            <input
              required
              maxLength={36}
              value={title}
              onChange={(e) => inscribe(e.target.value)}
            />
          </label>
          <label>
            Organisation or date (optional)
            <input
              maxLength={36}
              value={note}
              onChange={(e) => update(e.target.value)}
              placeholder="Company name or event date"
            />
          </label>
          <div className="award-actions">
            <input
              type="number"
              aria-label="Quantity"
              min={1}
              max={999}
              required
              value={qty || ""}
              onChange={(e) => quantity(+e.target.value)}
            />
            <button
              disabled={!recipient.trim() || !title.trim()}
              className="pc-btn"
            >
              <ShoppingBag size={18} />
              Add to bag · {money(style.price * qty)}
            </button>
          </div>
          <p>
            Sample price {money(style.price)} each. Add a separate entry for
            each recipient. Check the spelling before sending your request.
          </p>
          <ProductGuide
            description={
              style.description ||
              style.name +
                " is a personalised " +
                style.material.toLowerCase() +
                " award. Enter the name, title and optional organisation or date. Use a separate bag entry for each recipient."
            }
            active={style.material}
            options={styles.map((s) => s.material)}
          />
        </form>
      </div>
    </div>
  );
}
