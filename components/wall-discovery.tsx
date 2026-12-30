"use client";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useCatalog } from "./live-catalog";
import { asset, cost, money } from "@/app/wallpaper/catalog";
import { collectionLink } from "@/app/wallpaper/collections";
import type { FeaturedPrintSettings } from "@/lib/featured-prints";
import {
  wallSets,
  setMaterial,
  setSize,
  type WallSet,
} from "@/app/wallpaper/sets";

const themeCovers: Record<string, number> = {
  anime: 0,
  cricket: 5,
  cars: 2,
  motivation: 11,
  couples: 4,
  interiors: 9,
  devotional: 3,
  cinema: 6,
  fashion: 8,
  "vision-boards": 7,
};
const featuredThemes = [
  "anime",
  "cricket",
  "cars",
  "motivation",
  "couples",
  "interiors",
];

export function FeaturedPrints({
  settings,
}: {
  settings: FeaturedPrintSettings;
}) {
  const { designs, rates } = useCatalog();
  const prints = settings.items.flatMap((slug) => {
    const print = designs.find((design) => design.slug === slug);
    return print ? [print] : [];
  });
  if (!settings.enabled || !prints.length) return null;
  const price = Math.min(
    ...rates.map((_, material) => cost(material, 0, 0, rates).print),
  );
  return (
    <section className="discovery-section" aria-labelledby="featured-prints">
      <div className="discovery-section-title">
        <h2 id="featured-prints">{settings.title}</h2>
        <Link className="discovery-outline" href="/wallpaper">
          Shop all prints <ArrowRight size={17} />
        </Link>
      </div>
      <div className="featured-print-grid">
        {prints.map((print) => (
          <Link
            key={print.slug}
            href={"/wallpaper/" + print.slug}
            className="theme-tile"
            prefetch={false}
          >
            <div className="theme-image">
              <img
                src={asset(print.id)}
                srcSet={
                  asset("small" + print.id) +
                  " 220w, " +
                  asset(print.id) +
                  " 315w"
                }
                sizes="(max-width: 640px) 44vw, 290px"
                alt=""
                width="315"
                height="420"
                loading="lazy"
              />
              <span aria-hidden="true">
                <ArrowUpRight size={19} />
              </span>
            </div>
            <div className="theme-label">
              <h3>{print.name}</h3>
              <span>From {money(price)}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ThemeCards({ all = false }: { all?: boolean }) {
  const { artGroups, designs } = useCatalog();
  const themes = artGroups[0].groups;
  const order = all
    ? [
        ...featuredThemes,
        ...themes
          .map((t) => t.slug)
          .filter((slug) => !featuredThemes.includes(slug)),
      ]
    : featuredThemes;
  return (
    <div className="theme-grid">
      {order.map((slug) => {
        const theme = themes.find((item) => item.slug === slug);
        if (!theme?.ids.length) return null;
        const preferred = themeCovers[slug];
        const cover = theme.ids.includes(preferred) ? preferred : theme.ids[0];
        return (
          <Link
            key={slug}
            href={collectionLink(slug)}
            className="theme-tile"
            prefetch={false}
          >
            <div className="theme-image">
              <img
                loading="lazy"
                src={asset(cover)}
                srcSet={
                  asset("small" + cover) + " 220w, " + asset(cover) + " 315w"
                }
                sizes="(max-width: 450px) 44vw, (max-width: 1000px) 29vw, 205px"
                alt={designs[cover].name}
                width="315"
                height="420"
              />
              <span aria-hidden="true">
                <ArrowUpRight size={19} />
              </span>
            </div>
            <div className="theme-label">
              <h3>{theme.title}</h3>
              <span>
                {theme.ids.length} {theme.ids.length === 1 ? "print" : "prints"}
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function WallSetPreview({
  pack,
  eager = false,
}: {
  pack: WallSet;
  eager?: boolean;
}) {
  const { designs } = useCatalog();
  return (
    <div className={"set-preview set-preview-" + pack.slug} aria-hidden="true">
      <img
        className="set-room"
        src={asset(pack.room)}
        alt=""
        width="960"
        height="640"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
      />
      <div className="set-prints">
        {pack.ids.map((id) => (
          <img
            src={asset("small" + id)}
            alt=""
            width="220"
            height="293"
            key={id}
            loading={eager ? "eager" : "lazy"}
            title={designs[id].name}
          />
        ))}
      </div>
    </div>
  );
}

export function SetCards() {
  const { rates } = useCatalog();
  return (
    <div className="wall-set-grid">
      {wallSets.map((pack) => (
        <article className="wall-set-card" key={pack.slug}>
          <Link
            className="set-image-link"
            href={"/wallpaper/studio?set=" + pack.slug}
            aria-label={"Preview " + pack.name}
          >
            <WallSetPreview pack={pack} />
          </Link>
          <div className="wall-set-info">
            <h3>{pack.name}</h3>
            <p>{pack.description}</p>
            <div className="set-line">
              <span>{pack.ids.length} paper prints · 9 × 12 in</span>
              <strong>
                {money(
                  cost(setMaterial, setSize, 0, rates).total * pack.ids.length,
                )}
              </strong>
            </div>
            <Link
              className="discovery-outline"
              href={"/wallpaper/studio?set=" + pack.slug}
            >
              Preview and customise <ArrowRight size={17} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
