import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { storefrontInventory } from "@/lib/inventory";
import { catalogue } from "@/lib/stock";
import { shop } from "@/lib/store";
import {
  SetCards,
  FeaturedPrints,
  ThemeCards,
  WallSetPreview,
} from "@/components/wall-discovery";
import Features from "@/components/features";
import { wallSets } from "./wallpaper/sets";
import { defaultFeaturedPrints } from "@/lib/featured-prints";

export const metadata = {
  title: "Princorr | Posters, collections & gallery walls",
  description:
    "Find wall art by theme, start with a curated poster set, or design your own gallery wall in Wall Studio.",
};

export default async function HomePage() {
  const { features, featuredPrints } = await storefrontInventory();
  const promotions = features?.filter((feature) => feature.active) ?? [];
  const products = promotions.length
    ? (await catalogue(shop)).filter((product) => product.section === "prints")
    : [];
  return (
    <div className="discovery-shell discovery-home">
      <section className="discovery-hero">
        <div className="discovery-hero-content">
          <h1>
            A wall of
            <br /> <em>your own.</em>
          </h1>
          <p>
            Shop prints by theme, start with a coordinated poster set, or design
            your own gallery wall.
          </p>
          <div className="discovery-actions">
            <Link className="discovery-primary" href="/collections">
              Explore collections <ArrowRight size={18} />
            </Link>
            <Link className="discovery-text" href="/wallpaper">
              Shop all prints
            </Link>
          </div>
        </div>
        <div className="hero-room">
          <WallSetPreview pack={wallSets[0]} eager />
          <Link
            href="/wallpaper/studio?set=ronin-trio"
            className="hero-room-caption"
          >
            Ronin Trio <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <FeaturedPrints settings={featuredPrints ?? defaultFeaturedPrints} />

      <section className="discovery-section">
        <div className="discovery-section-title">
          <h2>Shop by theme</h2>
          <Link className="discovery-outline" href="/collections">
            All collections <ArrowRight size={17} />
          </Link>
        </div>
        <ThemeCards />
      </section>

      <section className="discovery-section">
        <div className="discovery-section-title">
          <div>
            <h2>Ready-to-style sets</h2>
            <p>
              Pick a trio, then preview it on a wall and adjust the finish or
              size.
            </p>
          </div>
          <Link className="discovery-outline" href="/wall-sets">
            All poster sets <ArrowRight size={17} />
          </Link>
        </div>
        <SetCards />
      </section>
      {!!promotions.length && (
        <section
          className="discovery-section"
          aria-label="Featured collections"
        >
          <Features features={promotions} list={products} />
        </section>
      )}
      <section className="studio-banner">
        <div>
          <h2>Build your own gallery wall</h2>
          <p>
            Choose a layout and preview your prints in a sample room or on a
            photo of your own wall.
          </p>
        </div>
        <Link className="discovery-primary" href="/wallpaper/studio">
          Open Wall Studio <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  );
}
