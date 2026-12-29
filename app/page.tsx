import { catalogue } from "@/lib/stock";
import { shop } from "@/lib/store";
import { storefrontInventory } from "@/lib/inventory";
import { presets } from "@/lib/features";
import StoreGrid from "@/components/store-grid";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Princorr | Wall art, posters & personalised gifts",
  description:
    "Shop original wall art in paper, acrylic, metal and sunboard, or design a gallery wall in Wall Studio.",
};

export default async function HomePage() {
  const products = (await catalogue(shop)).filter(
    (product) => product.section === "prints",
  );
  return (
    <div className="sales-page wall-art-home">
      <h1>Wall art &amp; gifts</h1>
      <nav className="sales-shortcuts" aria-label="Ways to shop wall art">
        <Link href="/wallpaper">
          Shop all posters <ArrowRight size={16} />
        </Link>
        <Link href="/wallpaper?collection=cricket">
          Cricket posters <ArrowRight size={16} />
        </Link>
        <Link href="/wallpaper?collection=couples">
          Gifts for couples <ArrowRight size={16} />
        </Link>
        <Link href="/wallpaper/studio">
          Open Wall Studio <ArrowRight size={16} />
        </Link>
      </nav>
      <StoreGrid
        id="shop-posters"
        features={(await storefrontInventory()).features ?? presets}
        list={products}
        groups={{}}
        heading="Shop individual prints"
      />
      <section className="sales-hero studio-entry">
        <div>
          <h2>Build your gallery wall</h2>
          <p>
            Pick a layout and preview your prints in a sample room or on a photo
            of your own wall.
          </p>
          <Link className="sales-action" href="/wallpaper/studio">
            Open Wall Studio <ArrowRight size={18} />
          </Link>
        </div>
        <img
          src="/princorr/space2.webp"
          alt="Living space for previewing wall art"
          width="560"
          height="370"
          loading="lazy"
        />
      </section>
      <p className="sales-help">
        Shopping for a business or event?{" "}
        <Link href="/business-printing">Business &amp; Event Printing →</Link>
      </p>
    </div>
  );
}
