"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Listing } from "@/lib/store";
import type { Feature } from "@/lib/features";
export default function Features({
  features,
  list,
}: {
  features: Feature[];
  list: Listing[];
}) {
  const [index, set] = useState(0);
  const active = features.filter(
    (f) => f.active && list.some((p) => f.items.includes(p.slug)),
  );
  const current = active[index] || active[0];
  if (!current) return null;
  const posters = current.items
    .flatMap((slug) => list.filter((p) => p.slug === slug))
    .slice(0, 3);
  return (
    <section className="spotlight" aria-label="Featured collections">
      <Link href={"/featured/" + current.id} key={current.id}>
        <div className="feature-text">
          <small>{current.label}</small>
          <h2>{current.title}</h2>
          <span>
            Shop collection <ArrowRight size={17} />
          </span>
        </div>
        <div aria-hidden className="feature-art">
          {posters.map((p) => (
            <img key={p.slug} alt="" src={p.image} />
          ))}
        </div>
      </Link>
      {active.length > 1 && (
        <div className="feature-tabs">
          {active.map((f, i) => (
            <button
              key={f.id}
              aria-pressed={current.id === f.id}
              data-shop-click="collection"
              onClick={() => set(i)}
            >
              {f.title}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
