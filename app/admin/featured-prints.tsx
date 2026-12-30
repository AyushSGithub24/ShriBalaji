"use client";
import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { useCatalog } from "@/components/live-catalog";
import { asset } from "@/app/wallpaper/catalog";
import {
  defaultFeaturedPrints,
  featuredPrintLimit,
  type FeaturedPrintSettings,
} from "@/lib/featured-prints";

type Props = {
  saved?: FeaturedPrintSettings;
  version: number;
  busy: boolean;
  run: (action: string, body: BodyInit) => Promise<void>;
};

export default function FeaturedPrintsSettings({
  saved,
  version,
  busy,
  run,
}: Props) {
  const { designs } = useCatalog();
  const [featured, setFeatured] = useState(saved ?? defaultFeaturedPrints);
  const [search, setSearch] = useState("");
  useEffect(() => {
    setFeatured(saved ?? defaultFeaturedPrints);
  }, [saved]);

  function toggle(slug: string) {
    setFeatured((current) => {
      if (current.items.includes(slug))
        return {
          ...current,
          items: current.items.filter((item) => item !== slug),
        };
      if (current.items.length >= featuredPrintLimit) return current;
      return { ...current, items: [...current.items, slug] };
    });
  }

  function moveEarlier(index: number) {
    setFeatured((current) => {
      const items = [...current.items];
      [items[index - 1], items[index]] = [items[index], items[index - 1]];
      return { ...current, items };
    });
  }

  const matching = designs.filter((print) =>
    (print.name + " " + print.themes.join(" "))
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <section className="sheet" aria-labelledby="featured-print-settings">
      <h2 id="featured-print-settings">Featured prints</h2>
      <label className="block">
        Section heading
        <input
          value={featured.title}
          maxLength={45}
          onChange={(event) =>
            setFeatured({ ...featured, title: event.target.value })
          }
        />
      </label>
      <label className="opt">
        <input
          type="checkbox"
          checked={featured.enabled}
          onChange={(event) =>
            setFeatured({ ...featured, enabled: event.target.checked })
          }
        />{" "}
        Show featured prints on the homepage
      </label>
      <h3 className="mt-5">
        Selected prints ({featured.items.length}/{featuredPrintLimit})
      </h3>
      <ol className="mt-2 grid gap-2">
        {featured.items.map((slug, index) => {
          const name =
            designs.find((print) => print.slug === slug)?.name ?? slug;
          return (
            <li
              key={slug}
              className="flex items-center gap-3 rounded-lg border p-2"
            >
              <span className="mr-auto">{name}</span>
              {index > 0 && (
                <button
                  aria-label={"Move " + name + " earlier"}
                  onClick={() => moveEarlier(index)}
                >
                  <ChevronUp size={18} />
                </button>
              )}
              <button
                aria-label={"Remove " + name}
                onClick={() => toggle(slug)}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ol>
      <label className="mt-4 block">
        Find prints to feature
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by artwork or theme"
        />
      </label>
      <div className="records" style={{ maxHeight: 235 }}>
        {matching.map((print) => (
          <button
            key={print.slug}
            aria-pressed={featured.items.includes(print.slug)}
            disabled={
              !featured.items.includes(print.slug) &&
              featured.items.length >= featuredPrintLimit
            }
            onClick={() => toggle(print.slug)}
          >
            <img src={asset("small" + print.id)} loading="lazy" alt="" />
            {print.name}
            <small>{print.category}</small>
          </button>
        ))}
        {!matching.length && <p>No matching prints.</p>}
      </div>
      <p className="text-sm text-muted-foreground">
        Choose up to four prints. They appear on the homepage in the order shown
        above.
      </p>
      <button
        className="buy"
        disabled={
          busy ||
          !featured.title.trim() ||
          (featured.enabled && !featured.items.length)
        }
        onClick={() =>
          run("featured-prints", JSON.stringify({ version, featured }))
        }
      >
        Save featured prints
      </button>
    </section>
  );
}
